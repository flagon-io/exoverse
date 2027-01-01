import { block, egg, hem, loft, type Species, worm, step } from './kit'

/** Legs up to there, hands down to here, and not much in between. Three eyes, as far apart as they go. */
export const stilt: Species = {
  name: 'Spindrel', high: 8.4, wide: 1.6, skins: ['#8fd66a', '#d9a066', '#d98bff', '#6adbb8'],
  make(b) {
    b.part([0, 0, 0], (c) => {
      const coat = [[4.5, 0.98, 0.78], [4.56, 1.03, 0.83], [5.2, 0.8, 0.64], [5.7, 0.7, 0.54], [6.0, 0.36, 0.32]] as [number, number, number][]
      c.add(loft(coat, { sides: 22 }), b.wear).ink(hem(coat[1], { sides: 22 }), [[0.06, 5.8, -0.5], [0.1, 5.2, -0.66], [0.12, 4.58, -0.84]])
      for (const y of [4.85, 5.2, 5.55]) c.add(block(0.15, 0.15, 0.08, [-0.1, y, -0.76 + (y - 4.85) * 0.24], { sides: 8 }), b.trim)
      const collar = [[5.84, 0.48, 0.42], [5.9, 0.54, 0.48], [6.24, 0.42, 0.38], [6.28, 0.36, 0.32]] as [number, number, number][]
      c.add(loft([[5.7, 0.26, 0.24], [7.0, 0.22, 0.2]], { soft: 2.3, sides: 12 }), b.skin).add(loft(collar, { soft: 2.4 }), b.trim).ink(hem(collar[1], { soft: 2.4 }))
    })
    const arms = [-1, 1].map((k) => b.part([k * 0.62, 5.6, 0], (c) => { c.arm([[0, 0, 0], [k * 0.62, -0.55, 0.05], [k * 0.86, -1.3, 0.05]], 0.2, b.wear, { size: 0.01, side: k }).arm([[k * 0.88, -1.4, 0.05], [k * 0.96, -2.2, 0], [k * 0.78, -3.0, -0.18]], 0.13, b.skin, { size: 1.05, side: k, cuff: b.skin }) }))
    const head = b.part([0, 6.75, 0], (c) => {
      // a hammer, more or less
      c.add(egg({ w: 1.0, h: 0.56, d: 0.56, y: 0.6, soft: 2.8, up: 2.6 }).solid(24, 12), b.skin)
      for (const k of [-1, 1]) c.add(egg({ w: 0.52, h: 0.62, d: 0.5, y: 0.68, soft: 2.6, up: 2.5 }).solid(16, 12).map((g) => g.translate(k * 1.2, 0, 0)), b.skin)
      const lid = b.some(0.12, 0.45)
      for (const x of [-1.2, 0, 1.2]) c.eye([x, x ? 0.74 : 0.7, x ? -0.52 : -0.58], x ? 0.72 : 0.5, x ? 0.86 : 0.56, { lid })
      c.brow([0, 1.16, -0.56], 0.9, b.some(-0.1, 0.1), b.dark, 0.18)
      c.mouth([0.05, 0.26, -0.57], 0.6, b.one([-0.1, 0.12, 0]))
    })
    const legs = [-0.4, 0.4].map((x) => b.part([x, 4.8, 0], (c) => { c.add(worm([[0, 0, 0], [x * 0.3, -2.1, -0.16], [x * 0.1, -4.42, 0]], [0.24, 0.17, 0.15], { sides: 10 }), b.skin).add(egg({ w: 0.25, h: 0.25, d: 0.25, y: -2.2, z: -0.13 }).solid(10, 8).map((g) => g.translate(x * 0.3, 0, 0)), b.dark); c.shoe([x * 0.1, -4.44, 0], 1.08, b.trim) }, b.ground))
    b.spots = { hat: { on: head, at: [0, 1.12, 0], wide: 0.66 }, neck: { on: b.body, at: [0, 6, 0], wide: 0.5 }, hand: { on: arms[1], at: [0.78, -3.65, -0.3], wide: 0.3 } }
    return (m) => {
      step(legs, m)
      arms.forEach((a, i) => a.rotation.set(-Math.sin(m.phase + i * Math.PI) * 0.4 * m.going - m.say * Math.max(0, Math.sin(m.time * 4 + i * 2.6)) * 0.35, 0, (i ? 1 : -1) * m.say * 0.12))
      b.body.position.y = m.ride
      b.body.rotation.z = -m.lean * 0.05
      head.rotation.set(Math.sin(m.phase * 2) * 0.05 * m.going, Math.sin(m.time * 0.6) * 0.2, Math.sin(m.time * 0.9) * 0.05 + m.say * Math.sin(m.time * 5) * 0.05)
    }
  },
}
