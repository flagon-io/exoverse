import { ball, block, deep, egg, hem, loft, paint, type Species, WHITE, worm, step } from '@/scene/people/species/kit'
import { crease, stare, teeth, upon } from '@/scene/people/species/figure'
import { mood } from './kin'

/** Goes about on its hands and does everything else with its feet, such as tea. Shakes hands with nobody, and has a reason. */
export const handed: Species = {
  name: 'Palpari', high: 5.6, wide: 2.2, skins: ['#5c4a62', '#6a4c58', '#4e4a68', '#6c5a5c'],
  cloths: ['#d8b458', '#ccaa50', '#e0be6c'],
  make(b) {
    const s = b.young ? 0.78 : 1
    const high = 4.05 * s
    const [face, tuft] = [paint('#e88c70'), b.one(['#e0a050', '#d8c4a0', '#c86a48'].map(paint))]
    const trunk = b.part([0, high, 0], (c) => {
      const g = egg({ w: 0.56 * s, h: 0.98 * s, d: 0.46 * s, y: -0.66 * s, z: 0.02, soft: 2.4, up: 2.3 })
      c.add(g.solid(22, 13), b.skin)
      c.add(egg({ w: 0.78 * s, h: 0.4 * s, d: 0.42 * s, y: 0.02, soft: 2.5, up: 2.2 }).solid(20, 10), b.skin)
      if (b.young) return
      const vest = [[-1.2, 0.5, 0.42, 0.02], [-1.14, 0.56, 0.48, 0.02], [-0.66, 0.62, 0.52, 0.02], [-0.2, 0.62, 0.5, 0.0], [0.08, 0.44, 0.42, -0.02]] as [number, number, number, number][]
      c.add(loft(vest, { soft: 2.4, sides: 20 }), b.wear).ink(hem(vest[1], { soft: 2.4 }), [[0, 0.04, -0.44], [0, -0.3, -0.51], [0, -0.7, -0.51], [0, -1.14, -0.47]])
      for (const y of [-0.12, -0.44, -0.76]) c.add(ball(0.11, 0.11, 0.06, [0.1, y, -0.5], 8), paint('#8a4a3a'))
      c.add(worm([[-0.3, -0.72, -0.46], [-0.1, -0.86, -0.55], [0.09, -0.76, -0.54]], [0.02, 0.02], { sides: 5, steps: 6 }), paint('#d8a83a'))
    })
    const h = egg({ w: 0.62, d: 0.56, h: 0.66, y: 0.66, soft: 2.4, up: 2.2, jaw: (v) => 1 - 0.1 * Math.max(0, -v) })
    const head = b.part([0, 0.26 * s, -0.16], (c) => {
      c.add(h.solid(24, 13), b.skin)
      const mask = egg({ w: 0.47, d: 0.18, h: 0.5, y: 0.62, z: -0.42, soft: 2.5, up: 2.3 })
      c.add(mask.solid(20, 11), face)
      stare(c, mask, { x: 0.185, y: 0.76, r: 0.185, brow: { color: deep(b.skin, 0.5), w: 0.34, thick: 0.09, up: 0.06, tilt: b.one([0.1, -0.12]) }, skin: deep(face, 0.9) })
      c.add(ball(0.26, 0.15, 0.14, upon(mask, 0, 0.52, 0.03), 9), deep(face, 0.86))
      c.mouth([0, 0.28, 0], 0.5, 0.1, { thick: 0.045, open: 0.36, on: mask })
      teeth(c, mask, [[-0.05, 0.3, 0.07, -0.08], [0.05, 0.3, 0.07, -0.07]])
      crease(c, mask, [[-0.31, 0.54], [-0.2, 0.49], [-0.1, 0.52]], [[0.31, 0.54], [0.2, 0.49], [0.1, 0.52]])
      for (const k of [-1, 1]) { c.add(ball(0.18, 0.3, 0.2, [k * 0.64, 0.68, 0.04], 9), face); for (const [y, l] of [[0.9, 0.3], [0.62, 0.42], [0.32, 0.34]]) c.add(worm([[k * 0.42, y, -0.16], [k * (0.62 + l * 0.3), y - 0.06, -0.14], [k * (0.62 + l), y - 0.24, -0.08]], [0.13, 0.12, 0.015], { sides: 7, steps: 5 }), tuft) }
      // combed over from one ear to the other, once, in the wind
      c.add(worm([[-0.5, 1.02, -0.2], [-0.12, 1.3, -0.3], [0.36, 1.26, -0.22], [0.74, 1.04, -0.1]], [0.05, 0.13, 0.12, 0.012], { sides: 8, steps: 10, flat: 0.6 }), b.old ? WHITE : tuft)
      if (b.old) c.add(worm([[0, 0.12, -0.5], [0, -0.2, -0.6], [0.04, -0.6, -0.5]], [0.2, 0.18, 0.015], { sides: 8, steps: 7 }), WHITE)
    }, trunk)
    if (b.young) head.scale.setScalar(1.08)
    // up over the shoulders and down to the floor, like a gate
    const span = 1.32 * s
    const props = [-1, 1].map((k) => b.part([k * 0.62 * s, high + 0.06, 0], (c) => {
      const l = high + 0.06
      c.add(worm([[-k * 0.1, -0.02, 0], [k * 0.34 * s, 0.34 * s, 0.05], [k * span, -l * 0.34, 0.12], [k * span * 0.86, -l * 0.7, 0], [k * span * 0.8, -l + 0.2, -0.04]], [0.26 * s, 0.27 * s, 0.24 * s, 0.17 * s, 0.13 * s], { sides: 12, steps: 22 }), b.skin)
      for (const t of [0.42, 0.56]) c.add(worm([[k * (span + 0.08), -l * t, 0.16], [k * (span + 0.24), -l * t - 0.12, 0.24], [k * (span + 0.2), -l * t - 0.34, 0.24]], [0.09, 0.09, 0.012], { sides: 6, steps: 5 }), tuft)
      const cuff = -l + 0.42
      c.add(loft([[cuff - 0.04, 0.19 * s, 0.2 * s, -0.02, k * span * 0.82], [cuff + 0.12, 0.2 * s, 0.21 * s, -0.02, k * span * 0.83]], { soft: 2, sides: 14 }), b.wear)
      // flat on the ground, fingers first
      const x = k * span * 0.8
      c.sole([x, -l + 0.2, -0.04], (c) => { c.add(egg({ w: 0.24 * s, h: 0.11 * s, d: 0.28 * s, y: -l + 0.12 * s, z: -0.16, soft: 2.6 }).solid(14, 8).map((g) => g.translate(x, 0, 0)), face)
      for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.13 * s; c.add(worm([[x + u, -l + 0.14, -0.3], [x + u * 1.35, -l + 0.13, -0.52 * s], [x + u * 1.6, -l + 0.055, -0.74 * s]], [0.085 * s, 0.08 * s, 0.05 * s], { sides: 7, steps: 5 }), face) }
      c.add(worm([[x - k * 0.18 * s, -l + 0.13, -0.12], [x - k * 0.36 * s, -l + 0.09, -0.28], [x - k * 0.4 * s, -l + 0.06, -0.42]], [0.08 * s, 0.075 * s, 0.045 * s], { sides: 7, steps: 5 }), face) })
    }, b.ground))
    // the feet have learned a trade
    const feet = [-1, 1].map((k) => b.part([k * 0.28 * s, -1.38 * s, -0.08], (c) => {
      c.add(worm([[0, 0, 0], [k * 0.36 * s, -0.14, -0.62 * s], [k * 0.14 * s, 0.1 * s, -1.02 * s]], [0.2 * s, 0.15 * s, 0.1 * s], { sides: 10, steps: 10 }), b.skin)
      const [x, y, z] = [k * 0.12 * s, 0.14 * s, -1.06 * s]
      c.add(egg({ w: 0.13 * s, h: 0.19 * s, d: 0.1 * s, y: y + 0.06, z, soft: 2.6 }).solid(12, 8).map((g) => g.translate(x, 0, 0)), face)
      for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.075 * s; c.add(worm([[x + u, y + 0.2 * s, z], [x + u * 1.3 - k * 0.02, y + 0.36 * s, z - 0.1], [x + u * 1.2 - k * 0.05, y + 0.38 * s, z - 0.24]], [0.05 * s, 0.05 * s, 0.035 * s], { sides: 6, steps: 5 }), face) }
      if (b.young) return
      const cup = paint('#c8563c')
      if (k > 0) { const r = [[y + 0.12, 0.16, 0.16, z - 0.26, x - 0.02], [y + 0.18, 0.2, 0.2, z - 0.26, x - 0.02], [y + 0.44, 0.24, 0.24, z - 0.26, x - 0.02]] as [number, number, number, number, number][]; c.add(loft(r, { soft: 2, sides: 16 }), WHITE).ink(hem(r[2], { soft: 2, sides: 16 })).add(loft([[y + 0.4, 0.21, 0.21, z - 0.26, x - 0.02], [y + 0.45, 0.21, 0.21, z - 0.26, x - 0.02]], { soft: 2, sides: 14 }), paint('#7a4a2c')) } else if (b.roll() < 0.6) c.add(block(0.42, 0.56, 0.1, [x, y + 0.42, z - 0.3], { sides: 8 }), cup).ink([[x - 0.12, y + 0.52, z - 0.37], [x + 0.12, y + 0.52, z - 0.37]], [[x - 0.12, y + 0.44, z - 0.37], [x + 0.08, y + 0.44, z - 0.37]])
    }, trunk))
    return (m) => {
      const q = mood(m)
      // one hand after the other, and the rest swings through
      step(props, m, { lift: 0.09 })
      b.body.position.y = m.ride + Math.sin(m.time * 1.7) * 0.015
      trunk.rotation.set(Math.sin(m.phase * 2) * 0.12 * m.going + Math.sin(m.time * 1.2) * 0.02, 0, -m.lean * 0.1 + Math.sin(m.time * 0.9) * 0.02)
      head.rotation.set(-trunk.rotation.x + q.shut * 0.15 - q.up * 0.1, Math.sin(m.time * 0.7) * 0.22, m.say * Math.sin(m.time * 5) * 0.05)
      feet.forEach((o, i) => { const k = i ? 1 : -1; const sip = i ? Math.max(0, Math.sin(m.time * 0.55) * 6 - 5) * (1 - m.say) * (1 - m.going) : 0; o.rotation.set(m.say * Math.max(0, Math.sin(m.time * 3 + i * 2)) * 0.45 + sip * 0.5, 0, k * m.say * 0.1) })
    }
  },
}
