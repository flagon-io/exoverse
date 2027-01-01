import { deep, hem, INK, loft, paint, type Species, step, stroke, WHITE } from './kit'

/** A very good suit. If there is somebody in it, they have not come forward. */
export const nobody: Species = {
  name: 'Nobody', high: 7, wide: 1.4, skins: ['#fffdf4', '#ffd8c0', '#c8e0ff'],
  make(b) {
    b.part([0, 0, 0], (c) => {
      const coat = [[1.7, 0.92, 0.7], [1.78, 0.98, 0.76], [2.7, 0.8, 0.62], [3.6, 1.0, 0.66], [4.3, 0.96, 0.6], [4.62, 0.6, 0.46]] as [number, number, number][]
      c.add(loft(coat, { sides: 24 }), b.wear).ink(hem(coat[1], { sides: 24 }))
      // a collar around nothing at all
      const collar = [[4.5, 0.42, 0.38], [4.56, 0.46, 0.42], [5.02, 0.44, 0.4]] as [number, number, number][]
      c.add(loft(collar, { soft: 2.2, open: true, thick: 0.06 }), WHITE).ink(hem(collar[2], { soft: 2.2 })).add(loft([[4.6, 0.38, 0.34], [4.66, 0.38, 0.34]], { soft: 2.2 }), INK)
      c.add(stroke([[0, 4.6], [0, 4.0], [0, 3.2]], [0.7, 0.42, 0.02], -0.7, 0.16), WHITE).add(stroke([[0, 4.55], [0, 4.1], [0.02, 3.3], [0, 3.0]], [0.2, 0.18, 0.32, 0.03], -0.74, 0.08), b.trim)
      for (const k of [-1, 1]) c.add(stroke([[k * 0.34, 4.55], [k * 0.44, 3.9], [k * 0.05, 2.9]], [0.26, 0.34, 0.06], -0.75, 0.16), deep(b.wear, 0.82))
      c.add(stroke([[0.5, 3.75], [0.72, 3.78]], 0.12, -0.7, 0.1), b.trim)
    })
    const [curl, brown] = [b.one([-0.62, -0.36, -0.8]), paint(b.one(['#5a3a26', '#e8e0d0', '#c0622f', '#2a2430']))]
    const glasses = b.part([0, 5.62, -0.4], (c) => {
      for (const k of [-1, 1]) c.add(stroke(Array.from({ length: 13 }, (_, i): [number, number] => [k * 0.4 + Math.sin((i / 12) * 6.283) * 0.31, 0.04 + Math.cos((i / 12) * 6.283) * 0.31]), 0.11, 0, 0.1), INK).add(stroke([[k * 0.7, 0.06], [k * 0.76, 0.08]], 0.08, 0.02, 0.75), INK)
      c.add(stroke([[-0.1, 0.06], [0, 0.1], [0.1, 0.06]], 0.07, 0, 0.08), INK)
      for (const k of [-1, 1]) c.add(stroke([[k * 0.04, -0.52], [k * 0.36, -0.42], [k * 0.72, curl]], [0.28, 0.27, 0.03], 0, 0.12), brown)
    })
    const hat = b.part([0, 6.25, 0], (c) => {
      const brim = [[-0.02, 0.8, 0.86], [0.02, 0.94, 1.0], [0.1, 0.94, 1.0]] as [number, number, number][]
      const round = { soft: 2, sides: 26 }
      c.add(loft(brim, round), b.wear).ink(hem(brim[2], round)).add(loft([[0.08, 0.62, 0.66], [0.6, 0.6, 0.64], [0.88, 0.44, 0.48], [0.95, 0.2, 0.2]], round), b.wear).add(loft([[0.09, 0.64, 0.68], [0.28, 0.635, 0.675]], round), b.trim)
    })
    const gloves = [-1, 1].map((k) => b.part([k * 0.98, 4.1, 0], (c) => { c.arm([[0, 0, 0], [k * 0.42, -0.6, 0.04], [k * 0.46, -1.3, -0.05]], 0.23, b.wear, { size: 0.01, side: k, cuff: WHITE }).hand([k * 0.48, -1.85, -0.1], 0.8, b.skin, k) }))
    const legs = [-0.4, 0.4].map((x) => b.part([x, 1.9, 0], (c) => { c.add(loft([[-1.28, 0.3, 0.32], [0, 0.36, 0.38]], { sides: 14 }), deep(b.wear, 0.8)); c.shoe([0, -1.52, 0], 1.05, b.trim) }, b.ground))
    b.spots.hand = { on: gloves[1], at: [0.48, -2.35, -0.2], wide: 0.3 }
    return (m) => {
      step(legs, m)
      b.body.position.y = m.ride
      gloves.forEach((g, i) => (g.rotation.x = -Math.sin(m.phase + i * Math.PI) * 0.5 * m.going + m.say * Math.sin(m.time * 5 + i * 2) * 0.3))
      glasses.position.y = 5.62 + Math.sin(m.time * 1.3) * 0.05
      glasses.rotation.set(0, Math.sin(m.time * 0.6) * 0.3, Math.sin(m.time * 0.9) * 0.05 + m.say * Math.sin(m.time * 10) * 0.06)
      // the hat is raised to whoever deserves it
      hat.position.y = 6.25 + Math.sin(m.time * 1.3 - 0.4) * 0.06 + m.say * (0.3 + 0.2 * Math.sin(m.time * 4))
      hat.rotation.set(Math.sin(m.time * 0.8) * 0.04, Math.sin(m.time * 0.6) * 0.3, -0.06)
    }
  },
}
