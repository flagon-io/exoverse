import { ball, egg, hem, loft, paint, type Species, step, WHITE, worm } from './kit'

/** Four minutes, it says. Any longer and it would not be itself. */
export const softboiled: Species = {
  name: 'Yolkel', high: 4.4, wide: 1.4, skins: ['#fff4e0', '#e8c8a0', '#c8e0d8', '#f8d8d0'],
  make(b) {
    const [round, yolk, steel] = [{ soft: 2, sides: 26 }, paint('#ffb52e'), paint('#c8d0d8')]
    const cup = b.part([0, 0, 0], (c) => {
      const china = [[0.62, 0.5, 0.5], [0.72, 0.62, 0.62], [1.0, 0.95, 0.95], [1.7, 1.24, 1.24], [1.86, 1.24, 1.24], [1.9, 1.14, 1.14]] as [number, number, number][]
      c.add(loft(china, round), b.wear).ink(hem(china[4], round)).add(loft([[1.2, 1.07, 1.07], [1.38, 1.14, 1.14]], round), b.trim)
    })
    const crack = (y: number) => (a: number) => y + 0.14 * (Math.abs(((Math.abs(a) / 0.4488) % 2) - 1) * 2 - 1)
    const shape = (y: number) => egg({ w: 1.12, h: 1.4, d: 1.1, y, soft: 2.05, up: 2.1, jaw: (s) => 1 - 0.12 * Math.max(0, s) })
    const shell = b.part([0, 0, 0], (c) => {
      const h = shape(2.35)
      c.add(h.shell({ high: crack(2.95), off: 0.001, sides: 56, rows: 10 }), b.skin).ink(h.edge(crack(2.95), 0.012, 56))
      if (b.roll() > 0.4) for (let i = 0; i < 16; i++) { const [x, y, z] = h.at(b.some(-3, 3), b.some(1.9, 2.75), 0.0); if (z > -0.8) c.add(ball(0.2, 0.18, 0.2, [x, y, z], 7), b.dark) }
      // what is inside looks over the edge
      c.add(egg({ w: 0.84, h: 0.62, d: 0.82, y: 2.95, soft: 2.1, up: 2.1 }).solid(20, 12), yolk).add(worm([[-0.62, 3.02, -0.5], [-0.98, 2.75, -0.62], [-1.0, 2.15, -0.6]], [0.2, 0.14, 0.17], { sides: 8 }), yolk)
      for (const k of [-1, 1]) c.eye([k * 0.32, 2.42, -1.05], 0.42, 0.56, { lid: k > 0 ? 0.1 : 0.3 })
      c.mouth([0, 1.99, -1.05], 0.36, 0.14, { tongue: yolk })
    })
    const lid = b.part([0.1, 3.42, 0.15], (c) => {
      const h = shape(-0.7)
      c.add(h.shell({ low: crack(-0.08), off: 0.03, sides: 56, rows: 8 }), b.skin).ink(h.edge(crack(-0.08), 0.045, 56)).add(egg({ w: 0.92, h: 0.06, d: 0.9, y: 0.06, soft: 2 }).solid(18, 6), WHITE)
    })
    // a spoon, held as others hold a cane
    const arm = b.part([1.02, 2.0, -0.2], (c) => { c.arm([[0, 0, 0], [0.45, -0.1, -0.15], [0.62, -0.32, -0.42]], 0.1, b.skin, { size: 0.5, cuff: b.skin }).add(worm([[0.66, 0.3, -0.5], [0.66, -1.9, -0.5]], [0.06, 0.05], { sides: 7 }), steel).add(egg({ w: 0.24, h: 0.34, d: 0.1, y: 0.55, z: -0.5, soft: 2, up: 2 }).solid(12, 8).map((g) => g.translate(0.66, 0, 0)), steel) })
    const legs = [-0.34, 0.34].map((x) => b.part([x, 0.75, 0], (c) => { c.add(loft([[-0.42, 0.13, 0.13], [0.05, 0.16, 0.16]], { soft: 2, sides: 9 }), b.dark); c.shoe([0, -0.4, 0], 0.95, b.trim) }, b.ground))
    return (m) => {
      step(legs, m)
      const say = m.say * Math.abs(Math.sin(m.time * 9))
      lid.position.y = 3.42 + say * 0.18 + m.ride
      lid.rotation.set(0.1 + Math.sin(m.time * 0.9) * 0.02, 0, -0.16 - say * 0.12)
      shell.rotation.z = Math.sin(m.time * 0.8) * 0.035 + Math.sin(m.phase) * 0.07 * m.going
      cup.rotation.z = -m.lean * 0.05
      arm.rotation.x = Math.sin(m.phase) * 0.2 * m.going
      b.body.position.y = m.ride
    }
  },
}
