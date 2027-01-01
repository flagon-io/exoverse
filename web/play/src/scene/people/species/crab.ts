import { egg, hem, loft, paint, plate, type Species, WHITE, worm, step } from './kit'
import { TRIPOD } from './gait'

/** Six legs, and a system for them. One claw is for coffee. */
export const crab: Species = {
  name: 'Scuttlin', high: 3.6, wide: 2.8, skins: ['#e8604a', '#4a9ac8', '#e8a84a', '#a868b8'],
  make(b) {
    const shell = b.part([0, 0, 0], (c) => {
      const h = egg({ w: 2.0, h: 0.92, d: 1.2, y: 1.55, soft: 2.7, up: 2.2, jaw: (s) => 1 - 0.18 * Math.max(0, -s) })
      const edge = (a: number) => 1.72 + 0.12 * Math.abs(Math.sin(a * 5))
      c.add(h.solid(28, 14), b.skin).add(h.shell({ low: edge, off: 0.09, sides: 40 }), b.dark).ink(h.edge(edge, 0.105, 60))
      // lodgers
      if (b.roll() < 0.5) for (const [a, y] of [[1.4, 2.2], [1.9, 2.38], [-1.5, 2.2], [-2.0, 2.4], [3.1, 2.3]]) { const [x, u, z] = h.at(a, y, 0.02); c.add(egg({ w: 0.2, h: 0.12, d: 0.2 }).solid(9, 6).map((g) => g.translate(x, u, z)), b.light) }
      for (const [a, y, s] of b.roll() < 0.35 ? [] : [[2.4, 2.1, 0.34], [2.7, 2.25, 0.24], [2.15, 2.25, 0.2], [-2.6, 2.15, 0.28]]) { const [x, u, z] = h.at(a, y, 0.1); c.add(loft([[0, s * 0.6, s * 0.6], [s * 0.8, s * 0.36, s * 0.36], [s * 0.8, s * 0.36, s * 0.36], [s * 0.86, s * 0.2, s * 0.2]], { soft: 2, sides: 8 }).map((g) => g.translate(x, u, z)), WHITE) }
      for (const k of [-1, 1]) {
        c.add(worm([[k * 0.42, 2.1, -0.8], [k * 0.5, 2.7, -0.92], [k * 0.5, 2.95, -0.95]], [0.13, 0.12, 0.13], { sides: 8 }), b.skin).add(egg({ w: 0.4, h: 0.42, d: 0.26, y: 3.12, z: -0.92, soft: 2.3, up: 2.3 }).solid(14, 8).map((g) => g.translate(k * 0.5, 0, 0)), b.skin)
        c.eye([k * 0.5, 3.12, -1.21], 0.58, 0.62, { lid: k > 0 ? 0.42 : 0.2 })
      }
      c.mouth([0, 1.35, -1.2], 0.9, -0.06, { open: 0.3 })
      const slip = [[0.62, 1.0, 0.62], [0.7, 1.4, 0.86], [0.95, 1.72, 1.06]] as [number, number, number][]
      c.add(loft(slip, { soft: 2.6 }), b.wear).ink(hem(slip[2], { soft: 2.6 }))
    })
    const legs = [-1, 1].flatMap((k) => [-0.55, 0, 0.55].map((z) => b.part([k * 1.45, 1.35, z], (c) => { c.add(worm([[0, 0, 0], [k * 0.62, 0.34, z * 0.3], [k * 1.08, -0.4, z * 0.5], [k * 1.12, -1.32, z * 0.55]], [0.19, 0.18, 0.15, 0.05], { sides: 8 }), b.dark) }, b.ground)))
    const claws = [-1, 1].map((k) => b.part([k * 1.5, 1.7, -0.75], (c) => {
      c.add(worm([[0, 0, 0], [k * 0.42, 0.1, -0.5], [k * 0.3, 0.42, -0.95]], [0.2, 0.2, 0.22], { sides: 9 }), b.skin)
      c.put({ x: k * 0.3, y: 0.42, z: -0.95, size: k > 0 ? 1.25 : 0.8 }, () => c.add(egg({ w: 0.42, h: 0.5, d: 0.3, y: 0.36, soft: 2.5 }).solid(16, 10), b.skin).add(worm([[-0.26, 0.6, 0], [-0.42, 1.0, 0], [-0.16, 1.34, 0]], [0.2, 0.17, 0.03], { sides: 8 }), b.skin).add(worm([[0.24, 0.6, 0], [0.36, 0.95, 0], [0.14, 1.18, 0]], [0.18, 0.15, 0.03], { sides: 8 }), b.dark))
      if (k < 0) c.add(loft([[1.25, 0.22, 0.22, -0.98, -0.34], [1.8, 0.28, 0.28, -0.98, -0.34]], { soft: 2, sides: 14 }), WHITE).add(loft([[1.79, 0.23, 0.23, -0.98, -0.34], [1.82, 0.23, 0.23, -0.98, -0.34]], { soft: 2, sides: 14 }), paint('#5e3727')).add(plate(0.24, 0.24, [-0.34, 1.52, -1.26], { soft: 2, deep: 0.1 }), b.wear)
    }))
    b.spots.hat = { on: shell, at: [0, 2.45, 0.25], wide: 0.7 }
    return (m) => {
      step(legs, m, { late: TRIPOD, lift: 0.2 })
      b.body.position.y = m.ride + m.rise * 0.04
      claws.forEach((o, i) => o.rotation.set(0, 0, Math.sin(m.time * 1.1 + i * 2) * 0.07 + m.say * Math.sin(m.time * 7 + i) * 0.14))
    }
  },
}
