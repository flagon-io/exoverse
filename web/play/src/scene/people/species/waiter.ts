import { ball, block, egg, hem, INK, loft, paint, plate, slab, type Species, WHITE, worm } from './kit'

/** One wheel, one eye, and a bow tie that came with the job. The plate is always level. */
export const waiter: Species = {
  name: 'Garsong', high: 4, wide: 1.4, skins: ['#cfd6dc', '#f1d9a8', '#a8c8b8'],
  make(b) {
    const chest = b.part([0, 0, 0], (c) => {
      const pot = [[0.86, 0.3, 0.3], [0.95, 0.52, 0.46], [1.5, 0.66, 0.56], [2.1, 0.62, 0.52], [2.3, 0.4, 0.36]] as [number, number, number][]
      c.add(loft(pot, { sides: 20 }), INK).add(slab([[-0.16, 1.08], [0.16, 1.08], [0.36, 2.16], [-0.36, 2.16]], -0.62, 0.14), WHITE)
      for (const y of [1.35, 1.62]) c.add(ball(0.09, 0.09, 0.05, [0, y, -0.63], 7), INK)
      for (const k of [-1, 1]) c.add(slab([[0, 2.03], [0.34, 2.2], [0.34, 1.82]].map(([x, y]): [number, number] => [x * k, y]), -0.72, 0.12), b.wear)
      c.add(ball(0.15, 0.17, 0.14, [0, 2.02, -0.7], 8), b.wear)
      c.add(loft([[2.2, 0.13, 0.13], [2.62, 0.13, 0.13]], { soft: 2, sides: 10 }), b.dark)
      // one arm for the plate, and one for the towel
      c.add(worm([[0.6, 1.95, 0], [1.0, 1.7, -0.1], [1.12, 2.1, -0.4], [1.1, 2.62, -0.55]], [0.1, 0.1, 0.1], { sides: 8 }), b.skin).add(block(0.36, 0.14, 0.36, [1.1, 2.66, -0.55]), INK)
      c.add(loft([[2.72, 0.42, 0.42, -0.55, 1.1], [2.76, 0.66, 0.66, -0.55, 1.1], [2.84, 0.7, 0.7, -0.55, 1.1]], { soft: 2, sides: 22 }), WHITE).ink(hem([2.84, 0.7, 0.7, -0.55, 1.1], { soft: 2, sides: 22 }))
      c.add(loft([[2.84, 0.4, 0.4, -0.55, 1.1], [2.95, 0.48, 0.48, -0.55, 1.1]], { soft: 2, sides: 16 }), paint(b.one(['#d99a4e', '#8a4a3a', '#8fd66a', '#e8a0b8']))).add(loft([[2.94, 0.42, 0.42, -0.55, 1.1], [3.08, 0.36, 0.36, -0.55, 1.1], [3.12, 0.2, 0.2, -0.55, 1.1]], { soft: 2, sides: 16 }), paint('#ffe27a')).add(ball(0.17, 0.17, 0.17, [1.1, 3.2, -0.55], 8), paint('#d5402f'))
      c.add(worm([[-0.6, 1.95, 0], [-0.98, 1.7, -0.05], [-0.92, 1.45, -0.4], [-0.5, 1.42, -0.74]], [0.1, 0.1, 0.1], { sides: 8 }), b.skin)
      const towel = [[-0.84, 1.55], [-0.4, 1.55], [-0.38, 0.95], [-0.86, 0.95]] as [number, number][]
      c.add(slab(towel, -0.86, 0.1), WHITE).add(slab([[-0.86, 1.02], [-0.38, 1.02], [-0.38, 1.1], [-0.86, 1.1]], -0.87, 0.04), b.wear)
    })
    const head = b.part([0, 2.6, 0], (c) => {
      c.add(egg({ w: 0.72, h: 0.52, d: 0.52, y: 0.5, soft: b.one([4, 2.4, 6]), up: 3.6 }).solid(24, 12), b.skin)
      c.add(plate(1.08, 0.72, [0, 0.52, -0.52], { soft: 4.2 }), INK).eye([0, 0.52, -0.56], 0.56, 0.56, { pupil: [0.4, 0.5] })
      for (const k of [-1, 1]) c.add(ball(0.2, 0.3, 0.3, [k * 0.76, 0.5, 0], 10), b.wear)
      c.add(loft([[0.98, 0.05, 0.05], [1.3, 0.05, 0.05]], { soft: 2, sides: 6 }), INK).add(ball(0.18, 0.18, 0.18, [0, 1.36, 0], 8), b.wear)
    })
    const wheel = b.part([0, 0.5, 0], (c) => {
      const tire = (r: number, w: number) => loft([[-w, r * 0.86, r * 0.86], [-w * 0.6, r, r], [w * 0.6, r, r], [w, r * 0.86, r * 0.86]], { soft: 2, sides: 22 }).map((g) => g.rotateZ(Math.PI / 2))
      c.add(tire(0.5, 0.2), INK).add(tire(0.26, 0.24), b.skin)
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.28; c.add(ball(0.05, 0.12, 0.12, [k * 0.25, Math.cos(a) * 0.15, Math.sin(a) * 0.15], 6), b.dark) }
    }, b.ground)
    b.spots.hat = { on: head, at: [0, 0.98, 0], wide: 0.5 }
    return (m) => {
      wheel.rotation.x -= (m.seconds * m.pace) / 0.5
      chest.rotation.set(-m.going * 0.12 + Math.sin(m.time * 1.7) * 0.02, 0, Math.sin(m.time * 1.3) * 0.03)
      head.position.y = 2.6 + Math.sin(m.time * 2.1) * 0.03
      head.rotation.set(m.going * 0.1, Math.sin(m.time * 0.8) * 0.3, m.say * Math.sin(m.time * 9) * 0.08)
    }
  },
}
