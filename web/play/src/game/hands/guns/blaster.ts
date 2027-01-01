/** The blaster: from the same drawer as the portal guns, and for the opposite. Two jaws that stay shut, a cell instead of a tank, and vanes on its back that stand up when it gets hot. */
import * as T from 'three'
import { sight } from '@/game/hands/blaster'
import { still } from '@/scene/earth/land'
import { band, c, Metal, metal, swung } from '@/scene/things/guns/kit'

const [TEAL, DEEP, BRASS, DARK, RED, CREAM] = ['#1f8a86', '#176a69', '#e6ac42', '#262a3a', '#e8472f', '#ffe9c0'].map(c)
const [COLD, HOT] = [new T.Color('#4fe3ff'), new T.Color('#ff5a2a')]
export const MUZZLE = new T.Vector3(0, 0.1, -0.66)

export function buildBlaster(faces: T.Material, lines: T.Material) {
  const [glow, cell, white] = [still(new T.MeshBasicMaterial({ color: COLD.clone() })), still(new T.MeshBasicMaterial({ color: COLD.clone() })), still(new T.MeshBasicMaterial({ color: '#ffffff' }))]
  const root = metal((m) => {
    m.cut([[0.035, 0.0], [-0.13, 0.0], [-0.15, -0.07, 0.04], [-0.135, -0.2, 0.1], [-0.2, -0.4, 0.03], [-0.17, -0.445, 0.02], [-0.05, -0.43, 0.02], [-0.03, -0.38, 0.04], [0.0, -0.18, 0.08], [-0.005, -0.09, 0.05]], 0.052, DARK, { bevel: 0.018 })
    for (const s of [-1, 1]) m.cut([[-0.035, -0.11, 0.03], [-0.105, -0.11, 0.03], [-0.1, -0.2, 0.06], [-0.155, -0.37, 0.03], [-0.07, -0.37, 0.03], [-0.035, -0.2, 0.05]], 0.008, RED, { x: s * 0.054, bevel: 0.004 })
    m.cut([[0.05, 0.0], [0.02, 0.0], [0.03, -0.07, 0.03], [0.055, -0.115, 0.01], [0.052, -0.06, 0.03]], 0.015, BRASS, { bevel: 0.005 })
    m.hose([[0, 0.0, 0.14], [0, -0.1, 0.14], [0, -0.155, 0.08], [0, -0.15, 0.0]], 0.013, DARK)
    // a body like a fist: short, high in front, and heavy at the end
    m.cut([[-0.2, -0.02, 0.04], [-0.26, 0.06, 0.06], [-0.22, 0.17, 0.06], [-0.06, 0.205, 0.05], [0.2, 0.215, 0.05], [0.32, 0.17, 0.03], [0.32, 0.03, 0.03], [0.16, -0.05, 0.06], [0.04, -0.02, 0.05]], 0.088, TEAL, { bevel: 0.034 })
    m.cut(swung([[-0.23, 0.12], [-0.1, 0.18], [0.1, 0.18], [0.27, 0.13], [0.12, 0.135], [-0.08, 0.13]]), 0.092, CREAM, { bevel: 0.008 })
    m.turn([[0.06, 0.3], [0.118, 0.31], [0.124, 0.33], [0.124, 0.37], [0.1, 0.4], [0.075, 0.4]], BRASS, [0, 0.1])
    // the jaws, which hold on to something that wants out
    for (const s of [1, -1]) m.put({ y: 0.1, size: [1, s, 1] }, () => {
      m.cut(band([[0.34, 0.1], [0.43, 0.118], [0.53, 0.1], [0.62, 0.055]], [0.05, 0.075, 0.07, 0.03]), 0.062, DEEP, { bevel: 0.02 })
      m.cut([[0.53, 0.128], [0.63, 0.075, 0.01], [0.655, 0.03, 0.01], [0.6, 0.035]], 0.068, BRASS, { bevel: 0.014 })
    })
    m.turn([[0.012, 0.36], [0.03, 0.38], [0.03, 0.44], [0.018, 0.46]], BRASS, [0, 0.1], 14)
    // what holds the cell, on the side where one sees it
    m.turn([[0.02, -0.17], [0.05, -0.165], [0.052, -0.12], [0.04, -0.12]], BRASS, [-0.108, 0.07], 18); m.turn([[0.04, 0.085], [0.052, 0.085], [0.05, 0.13], [0.02, 0.14]], BRASS, [-0.108, 0.07], 18)
    m.hose([[-0.108, 0.07, 0.13], [-0.115, 0.075, 0.21], [-0.1, 0.09, 0.29], [-0.07, 0.1, 0.33]], 0.013, RED)
    for (const s of [-1, 1]) m.wheel([[0, 0], [0.026, 0], [0.026, 0.012 * s], [0.014, 0.018 * s], [0, 0.018 * s]], BRASS, [s * 0.088, 0.02, 0.2], 6, 80)
    m.cut([[0.24, 0.21], [0.27, 0.25, 0.01], [0.31, 0.245, 0.01], [0.32, 0.17]], 0.01, RED, { bevel: 0.004 })
    // a clock for how hot it is
    m.put({ y: 0.21, z: 0.2, turn: [-0.7, 0, 0] }, () => { m.turn([[0, -0.03], [0.066, -0.03], [0.072, -0.02], [0.072, 0], [0.06, 0.006]].map(([r, f]) => [r, -f - 0.02]) as [number, number][], DARK, [0, 0], 22) })
  }, faces, lines)
  const plain = (draw: (m: Metal) => void, mat: T.Material) => { const m = new Metal(); draw(m); const g = m.into(new T.Group(), mat, undefined, false); root.add(g); return g }
  plain((m) => m.turn([[0.044, -0.13], [0.044, 0.095]], COLD, [-0.108, 0.07], 18), cell)
  plain((m) => m.box([0.004, 0.013, 0.17], [-0.15, 0.088, -0.015], COLD), white)
  // what is between the jaws
  const heart = plain((m) => m.drop(0.045, [0, 0.1, 0.51], COLD, [0.7, 0.95, 1.9]), glow)
  const vanes = [0, 1, 2, 3].map((i) => {
    const g = metal((m) => m.cut([[-0.03, 0], [-0.045, 0.05, 0.01], [-0.01, 0.07, 0.01], [0.012, 0.0]], 0.062 - i * 0.004, i % 2 ? BRASS : DEEP, { bevel: 0.008 }), faces, lines)
    const under = new Metal(); under.box([0.1 - i * 0.006, 0.03, 0.02], [0, 0.012, -0.006], COLD); under.into(g, glow, undefined, false)
    g.position.set(0, 0.196, 0.075 - i * 0.068)
    root.add(g)
    return g
  })
  const dial = new T.Group()
  dial.position.set(0, 0.226, 0.219)
  dial.rotation.x = -0.7
  const face = new Metal(); face.add(new T.CircleGeometry(0.056, 24), CREAM); face.add(new T.RingGeometry(0.036, 0.054, 10, 1, -1.0, 1.1).translate(0, 0, 0.001), RED)
  const lit = still(new T.MeshBasicMaterial({ vertexColors: true }))
  face.into(dial, lit, undefined, false)
  const needle = new T.Group(); const hand = new Metal(); hand.add(new T.PlaneGeometry(0.009, 0.05).translate(0, 0.02, 0.003), DARK); hand.into(needle, lit, undefined, false)
  dial.add(needle); root.add(dial)
  let [heat, beat] = [0, 0]
  return {
    root, tip: MUZZLE,
    fire() { beat = 1 },
    tick(seconds: number) {
      heat += ((sight.armed ? sight.heat : 0) - heat) * (1 - Math.exp(-14 * seconds))
      beat *= Math.exp(-12 * seconds)
      glow.color.copy(COLD).lerp(HOT, heat).lerp(white.color, beat * 0.7)
      cell.color.copy(COLD).lerp(HOT, heat * heat)
      heart.scale.setScalar(1 + beat * 0.35)
      heart.position.set(0, -0.1 * beat * 0.35, 0.51 * beat * 0.35)
      vanes.forEach((v, i) => (v.rotation.x = Math.max(0, heat * 1.15 - i * 0.12)))
      needle.rotation.z = 2.1 - heat * 4.2
    },
    dispose() { root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) o.geometry.dispose() }); for (const m of [glow, cell, white, lit]) m.dispose() },
  }
}
export type Blaster = ReturnType<typeof buildBlaster>
