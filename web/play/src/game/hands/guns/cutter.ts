/**
 * The cutter, out of the field kit of the Office: it takes samples, and opens nothing. A box with a loop to hold it by at the back and a bar for the other
 * hand in front, like any saw, only that what cuts is light: fins, a cone of clay, and a tip that is far too hot. Whatever one has made for it sits on it.
 */
import * as T from 'three'
import { ON_CUTTER, type OnCutter } from '@/rules/things/guns'
import type { Part } from '@/rules/story/story'
import { still } from '@/scene/earth/land'
import { story } from '@/state/story'
import { BAR, SLOPE } from '@/scene/things/guns/clench'
import { type At, band, c, type Cut, Metal, metal } from '@/scene/things/guns/kit'
import { ARM, arm, crown, ear } from '@/scene/things/guns/parts'

export type CutterShown = { kit: readonly Part[] }
export const myCutter = (): CutterShown => ({ kit: story().kit })
/** What it cuts with: the yellow of a welder's flame. No portal has that color. */
export const BEAM = '#ffd54a'

const [CREAM, OXBLOOD, STEEL, IRON, RUBBER, PLATE, CLAY, BARE] = ['#ece2c8', '#8f2f2b', '#a9b1b8', '#4b4f5c', '#2b2a33', '#c9a45c', '#f6efe4', '#8b9096'].map(c)
/** The line on which it cuts, and where the front begins. */
const [AXIS, FRONT] = [0.2, 0.44]
/** Its number: each letter as strokes in a field of 2 by 4. */
const LETTERS: Record<string, [number, number][]> = {
  O: [[0, 0], [2, 0], [2, 4], [0, 4], [0, 0]], S: [[0, 0], [2, 0], [2, 2], [0, 2], [0, 4], [2, 4]], D: [[0, 0], [1.3, 0], [2, 0.8], [2, 3.2], [1.3, 4], [0, 4], [0, 0]],
  4: [[1.5, 0], [1.5, 4], [0, 1.3], [2, 1.3]], 1: [[0.4, 3.2], [1.1, 4], [1.1, 0]], 7: [[0, 4], [2, 4], [0.7, 0]],
}
const NUMBER = 'OSD 417'
/** Written on a side of it, to be read from there. */
function written(m: Metal, side: number, x: number, u: number, f: number, size: number) {
  const step = size * 2.9
  ;[...NUMBER].forEach((l, i) => {
    const at = ([a, b]: [number, number]): At => [side * x, u + (b - 2) * size, f + side * ((i - (NUMBER.length - 1) / 2) * step + (a - 1) * size)]
    const way = LETTERS[l] ?? []
    for (let k = 1; k < way.length; k++) m.rod(at(way[k - 1]), at(way[k]), size * 0.3, RUBBER, 5)
  })
}

function body(m: Metal) {
  // the grip, and the loop around it: nobody lets go of that by accident
  const grip: Cut[] = [[0.035, 0.0], [-0.13, 0.0], [-0.15, -0.07, 0.04], [-0.135, -0.2, 0.1], [-0.2, -0.42, 0.03], [-0.05, -0.43, 0.02], [0.0, -0.18, 0.08]]
  m.cut(grip, 0.05, RUBBER, { bevel: 0.018 })
  m.cut([[0.05, 0.0], [0.02, 0.0], [0.03, -0.07, 0.03], [0.055, -0.115, 0.01], [0.065, -0.1, 0.01], [0.052, -0.06, 0.03]], 0.018, OXBLOOD, { bevel: 0.005 })
  m.cut(band([[-0.19, -0.42], [-0.05, -0.475], [0.16, -0.43], [0.27, -0.29], [0.3, -0.12], [0.3, 0.02]], [0.07, 0.075, 0.066, 0.062, 0.07, 0.1]), 0.042, RUBBER, { bevel: 0.014 })
  // the box, with corners that have been dropped on
  m.cut([[0.44, 0.0, 0.03], [-0.2, -0.015, 0.03], [-0.3, 0.05, 0.03], [-0.3, 0.2, 0.03], [-0.22, 0.255, 0.04], [0.3, 0.255, 0.04], [0.44, 0.215, 0.03]], 0.108, CREAM, { bevel: 0.026 })
  m.cut([[0.33, -0.012, 0.02], [0.21, -0.012, 0.02], [0.21, 0.267, 0.02], [0.3, 0.267, 0.03], [0.33, 0.256, 0.02]], 0.115, OXBLOOD, { bevel: 0.02 })
  m.cut([[0.465, -0.005, 0.02], [0.41, -0.012, 0.01], [0.41, 0.292, 0.01], [0.465, 0.29, 0.02]], 0.113, IRON, { bevel: 0.012 })
  // what it runs on: a brick at the back, with a catch
  m.cut([[-0.285, 0.035, 0.02], [-0.4, 0.045, 0.03], [-0.42, 0.19, 0.03], [-0.285, 0.205, 0.02]], 0.088, RUBBER, { bevel: 0.022 })
  m.box([0.07, 0.018, 0.05], [0, 0.21, -0.33], OXBLOOD)
  for (const u of [0.085, 0.12, 0.155]) m.box([0.13, 0.012, 0.012], [0, u, -0.418], BARE)
  // the bar: a loop that stands out to the left, so that the hand is never in front of the tip
  const [x, u, z] = BAR
  const on = (k: number, r = 0): At => [x + SLOPE[0] * k, u + SLOPE[1] * k + r, -z]
  for (const h of [0.205, 0.05]) m.wheel([[0, 0], [0.046, 0], [0.046, -0.022], [0.03, -0.034], [0, -0.034]].reverse() as [number, number][], STEEL, [-0.112, h, 0.385], 6, 80)
  m.hose([[-0.12, 0.205, 0.385], [-0.155, 0.23, 0.383], [-0.185, 0.27, -z], on(-0.2), on(-0.16)], 0.028, IRON, { sides: 9, steps: 30 })
  m.hose([on(0.16), on(0.2), [-0.65, 0.07, -z], [-0.56, 0.0, -z], [-0.32, 0.03, 0.383], [-0.12, 0.05, 0.385]], 0.028, IRON, { sides: 9, steps: 30 })
  m.rod(on(-0.19), on(0.19), 0.044, RUBBER, 14)
  for (const s of [-1, 1]) m.rod(on(s * 0.178), on(s * 0.208), 0.053, OXBLOOD, 14)
  // the plate with its number, on both sides
  for (const s of [-1, 1]) {
    m.cut([[-0.27, 0.075, 0.012], [-0.27, 0.165, 0.012], [0.005, 0.165, 0.012], [0.005, 0.075, 0.012]], 0.005, PLATE, { x: s * 0.111, bevel: 0.002 })
    m.bolts([[s * 0.116, 0.12, -0.258], [s * 0.116, 0.12, -0.007]], 0.007, IRON, 0.006)
    written(m, s, 0.1165, 0.12, -0.1325, 0.0115)
  }
  // where the paint is gone
  for (const [s, f, u, k] of [[-1, -0.24, 0.215, 1.2], [-1, 0.16, 0.225, 1], [-1, 0.375, 0.05, 0.9], [-1, -0.12, 0.022, 1.3], [1, -0.2, 0.22, 1], [1, 0.13, 0.03, 1.2], [1, 0.37, 0.19, 0.8]]) m.cut([[f - 0.032 * k, u], [f - 0.008, u + 0.015 * k], [f + 0.012, u + 0.004], [f + 0.03 * k, u + 0.011], [f + 0.018, u - 0.013 * k], [f - 0.01, u - 0.007]], 0.003, BARE, { x: s * 0.1085, bevel: 0 })
  m.cut([[-0.18, 0.256], [-0.1, 0.258], [-0.06, 0.256], [-0.09, 0.254]], 0.05, BARE, { x: 0.03, bevel: 0 })
  // a cable that somebody mended once
  m.hose([[0.075, 0.17, -0.3], [0.128, 0.2, -0.2], [0.134, 0.205, 0.0], [0.13, 0.21, 0.2], [0.1, 0.19, 0.42]], 0.012, RUBBER)
  m.box([0.03, 0.036, 0.05], [0.134, 0.205, 0.05], CREAM)
  // the housing of the fan, on the side one sees
  m.wheel([[0.074, 0], [0.074, -0.014], [0.062, -0.018], [0.054, -0.014], [0.054, 0]].reverse() as [number, number][], IRON, [-0.108, 0.12, 0.105], 24)
  // and the clock on its back
  m.put({ y: 0.268, z: 0.2, turn: [-0.75, 0, 0] }, () => m.turn(([[0, -0.03], [0.07, -0.03], [0.076, -0.02], [0.076, 0], [0.064, 0.006]] as const).map(([r, f]): [number, number] => [r, -f - 0.02]), IRON, [0, 0], 22))
}
/** What is in front, and goes along with the long arm. */
function nose(m: Metal) {
  m.turn([[0, FRONT], [0.088, FRONT], [0.1, FRONT + 0.02], [0.1, FRONT + 0.05], [0.07, FRONT + 0.06], [0, FRONT + 0.06]], IRON, [0, AXIS])
  for (const [i, r] of [0.104, 0.097, 0.089, 0.08].entries()) { const f = FRONT + 0.085 + i * 0.042; m.turn([[0.03, f - 0.009], [r, f - 0.009], [r, f + 0.009], [0.03, f + 0.009]], i % 2 ? BARE : STEEL, [0, AXIS]) }
  m.turn([[0.05, FRONT + 0.23], [0.066, FRONT + 0.232], [0.06, FRONT + 0.27], [0.034, FRONT + 0.335], [0.022, FRONT + 0.335], [0.022, FRONT + 0.31]], CLAY, [0, AXIS], 20)
  // a chin that catches what drips
  m.cut(band([[FRONT + 0.035, 0.125], [FRONT + 0.045, 0.06], [FRONT + 0.12, 0.028], [FRONT + 0.24, 0.05], [FRONT + 0.33, 0.1]], [0.05, 0.05, 0.036, 0.03, 0.012]), 0.075, OXBLOOD, { bevel: 0.01 })
}

/** In feet, held at the origin, with its front to -z. It takes both hands. */
export function buildCutter(faces: T.Material, lines: T.Material, now: () => CutterShown = myCutter) {
  const [hot, tipped, lamps] = [still(new T.MeshBasicMaterial({ color: BEAM })), still(new T.MeshBasicMaterial({ color: BEAM })), still(new T.MeshBasicMaterial({ vertexColors: true }))]
  const [COLD, WARM, WHITE] = [new T.Color('#a8492a'), new T.Color(BEAM), new T.Color('#fffbe6')]
  const root = new T.Group()
  const tip = new T.Vector3()
  type Made = { all: T.Group; head: T.Group; fan: T.Group; needle: T.Group; drop: T.Mesh; crown: T.Group | null; ears: T.Group[] }
  let made: Made | null = null
  let [is, heat, spin, turned, grown, time] = ['-', 0, 0, 0, 1, 0]
  const scrap = () => { made?.all.removeFromParent(); made?.all.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) o.geometry.dispose() }) }
  const plain = (draw: (m: Metal) => void, mat: T.Material, into: T.Object3D) => { const m = new Metal(); draw(m); m.into(into, mat, undefined, false) }
  function build(seen: OnCutter[]): Made {
    const has = (p: OnCutter) => seen.includes(p)
    const long = has('reach') ? ARM : 0
    const all = metal((m) => { body(m); if (long) arm(m, AXIS, FRONT) }, faces, lines)
    const head = metal(nose, faces, lines)
    head.position.z = -long
    // what glows between the fins, at the very end, and in a slit on top, where whoever holds it sees it
    plain((m) => { for (const x of [-0.05, 0, 0.05]) m.box([0.03, 0.012, 0.022], [x, 0.292, 0.437], WARM) }, hot, all)
    plain((m) => m.turn([[0, FRONT + 0.055], [0.052, FRONT + 0.055], [0.052, FRONT + 0.235], [0, FRONT + 0.235]], WARM, [0, AXIS], 18), hot, head)
    const drop = new T.Mesh(new T.SphereGeometry(0.024, 12, 8), tipped)
    drop.position.set(0, AXIS, -FRONT - 0.335)
    head.add(drop)
    const ring = has('blade') ? metal(crown, faces, lines) : null
    if (ring) { ring.position.set(0, AXIS, -FRONT - 0.275); head.add(ring) }
    const fan = metal((m) => { for (let i = 0; i < 5; i++) m.put({ turn: [(i / 5) * Math.PI * 2, 0, 0] }, () => m.box([0.006, 0.04, 0.024], [0, 0.03, 0], STEEL, [0, 0.5, 0])); m.wheel([[0, -0.008], [0.014, -0.008], [0.014, 0.006], [0, 0.006]], OXBLOOD, [0, 0, 0], 10) }, faces, lines)
    fan.position.set(-0.114, 0.12, -0.105)
    const dial = new T.Group()
    dial.position.set(0, 0.284, 0.219)
    dial.rotation.x = -0.75
    plain((m) => { m.add(new T.CircleGeometry(0.06, 24), CREAM); m.add(new T.RingGeometry(0.038, 0.057, 10, 1, -0.7, 1.1).translate(0, 0, 0.001), OXBLOOD) }, lamps, dial)
    const needle = new T.Group()
    plain((m) => m.add(new T.PlaneGeometry(0.009, 0.052).translate(0, 0.021, 0.003), RUBBER), lamps, needle)
    dial.add(needle)
    const ears = has('ears') ? [1, -1].map((s) => {
      const [m, l] = [new Metal(), new Metal()]
      ear(m, l, s)
      m.rod([-s * 0.012, -0.05, 0], [0, 0.004, 0], 0.014, IRON)
      const g = l.into(m.into(new T.Group(), faces, lines), lamps, undefined, false)
      g.position.set(s * 0.085, 0.29, -0.02)
      g.scale.setScalar(0.85)
      return g
    }) : []
    all.add(head, fan, dial, ...ears)
    all.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = false })
    root.add(all)
    tip.set(0, AXIS, -FRONT - 0.35 - long)
    return { all, head, fan, needle, drop, crown: ring, ears }
  }
  return {
    root, tip,
    two: () => true,
    /** cutting: whether the beam is in something. calm: for whoever would rather have nothing move by itself. */
    tick(seconds: number, _moving = 0, { cutting = false, calm = false } = {}) {
      time += seconds
      const kit = now().kit
      const seen = ON_CUTTER.filter((p) => kit.includes(p))
      if (seen.join() !== is) {
        // whatever is new on it pops up, but not the first time
        if (made) grown = calm ? 1 : 0
        is = seen.join()
        scrap()
        made = build(seen)
      }
      const m = made!
      // hot at once, and cold only after a while
      heat += (+cutting - heat) * (1 - Math.exp(-(cutting ? 3.2 : 0.9) * seconds))
      spin += (+cutting - spin) * (1 - Math.exp(-(cutting ? 9 : 2) * seconds))
      const flicker = calm ? 0 : Math.sin(time * 47) * 0.5 + Math.sin(time * 71) * 0.5
      hot.color.copy(COLD).lerp(WARM, Math.min(1, heat * 1.3)).lerp(WHITE, Math.max(0, heat - 0.75) * 1.2)
      tipped.color.copy(WARM).lerp(WHITE, spin * 0.8)
      m.drop.scale.setScalar(0.85 + spin * (0.55 + flicker * 0.14))
      if (!calm) turned += seconds * (1.4 + spin * 26)
      m.fan.rotation.x = turned
      if (m.crown) m.crown.rotation.z = turned * 0.45
      m.head.position.x = flicker * 0.0022 * spin
      m.needle.rotation.z = 1.9 - heat * 3.4 + flicker * 0.05 * spin
      m.ears.forEach((g, i) => { if (!calm) g.rotation.set(Math.sin(time * 0.9 + i * 2) * 0.14, Math.sin(time * 0.6 + i * 1.3) * 0.3, Math.sin(time * 1.1 + i) * 0.06) })
      if (grown < 1) { grown = Math.min(1, grown + seconds * 2.6); m.all.scale.setScalar(1 + Math.sin(grown * Math.PI) * 0.1 * (1 - grown * 0.4)) }
    },
    dispose() { scrap(); for (const m of [hot, tipped, lamps]) m.dispose() },
  }
}
export type Cutter = ReturnType<typeof buildCutter>
