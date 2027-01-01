import { ball, block, deep, egg, INK, loft, paint, plate, type Species, WHITE, worm, step } from './kit'
import { CROSS } from './gait'

/** Very small, and very comfortable. The armchair does the walking and has not been thanked. */
export const chair: Species = {
  name: 'Settler', high: 4.8, wide: 1.9, skins: ['#ffb8a0', '#a0e0c0', '#d8b0ff', '#ffe08a'],
  make(b) {
    const cloth = b.wear
    const pattern = b.one(['plain', 'dots', 'stripes'])
    const ear = b.some(0.5, 1.5)
    const seat = b.part([0, 0, 0], (c) => {
      c.add(block(2.9, 0.9, 2.3, [0, 1.35, 0], { bevel: 0.22 }), cloth).add(block(2.0, 0.44, 1.9, [0, 1.9, -0.2], { bevel: 0.18 }), b.trim).ink([[-0.95, 1.8, -1.16], [0.95, 1.8, -1.16]])
      c.add(loft([[1.2, 1.3, 0.34, 0.95], [2.8, 1.42, 0.4, 1.05], [3.9, 1.3, 0.38, 1.2], [4.3, 0.9, 0.28, 1.25]], { soft: 3.4, sides: 22 }), cloth)
      for (const [x, y] of [[-0.6, 3.3], [0, 3.6], [0.6, 3.3], [-0.3, 2.8], [0.3, 2.8]]) c.add(ball(0.18, 0.18, 0.1, [x, y, 0.68 + (y - 2.8) * 0.12], 8), deep(cloth, 0.6))
      for (const k of [-1, 1]) c.add(block(0.62, 1.3, 2.3, [k * 1.42, 1.85, 0], { bevel: 0.24 }), cloth).add(worm([[k * 1.42, 2.4, 1.0], [k * 1.42, 2.4, -1.14]], [0.4, 0.4], { sides: 12 }), cloth).add(plate(0.5, 0.5, [k * 1.42, 2.4, -1.2], { soft: 2 }), b.trim)
      if (pattern === 'dots') for (let i = 0; i < 9; i++) c.add(plate(0.26, 0.26, [-1.2 + i * 0.3, 1.2 + (i % 2) * 0.26, -1.18], { soft: 2, sides: 9 }), b.trim)
      if (pattern === 'stripes') for (let i = 0; i < 6; i++) c.add(plate(0.2, 0.62, [-1.05 + i * 0.42, 1.34, -1.18], { soft: 6 }), b.trim)
      // a lace thing over the back, for hair that was never there, and a cup
      c.add(loft([[3.6, 0.62, 0.42, 1.17], [4.36, 0.6, 0.36, 1.25]], { soft: 4 }), WHITE).add(loft([[2.78, 0.16, 0.16, -0.5, 1.42], [3.1, 0.2, 0.2, -0.5, 1.42]], { soft: 2, sides: 12 }), WHITE)
    })
    const one = b.part([-0.1, 2.1, -0.1], (c) => {
      c.add(egg({ w: 0.5, h: 0.46, d: 0.44, y: 0.36, soft: 2.7 }).solid(18, 10), b.skin).add(egg({ w: 0.62, h: 0.5, d: 0.5, y: 1.02, z: -0.04, soft: 2.8 }).solid(20, 12), b.skin)
      for (const k of [-1, 1]) c.eye([k * 0.25, 1.1, -0.58], 0.4, 0.44, { lid: 0.4 }).add(worm([[k * 0.46, 1.3, 0], [k * 0.72, 1.3 + 0.36 * ear, 0.02], [k * 0.96, 1.32 + 0.2 * ear, 0]], [0.1, 0.16, 0.03], { sides: 7 }), b.dark).add(worm([[k * 0.22, 0.12, -0.3], [k * 0.26, 0.06, -0.72], [k * 0.3, 0.12, -0.9]], [0.12, 0.11, 0.13], { sides: 8 }), b.dark)
      c.mouth([0, 0.78, -0.54], 0.32, 0.12, { thick: 0.05 })
      c.add(worm([[0.42, 0.55, -0.1], [0.72, 0.5, -0.4], [0.86, 0.72, -0.6]], [0.09, 0.09, 0.1], { sides: 7 }), b.skin).add(worm([[-0.42, 0.55, -0.1], [-0.74, 0.62, -0.2], [-1.1, 0.72, -0.4]], [0.09, 0.09, 0.1], { sides: 7 }), b.skin)
      // the remote
      c.add(block(0.14, 0.12, 0.42, [0.88, 0.8, -0.74]), INK)
    })
    b.spots.hat = { on: one, at: [0, 1.48, -0.02], wide: 0.42 }
    const wood = paint('#7a4a34')
    const legs = [[-1, -1], [1, 1], [1, -1], [-1, 1]].map(([x, z]) => b.part([x * 1.12, 1.05, z * 0.85], (c) => { c.add(worm([[0, 0, 0], [x * 0.18, -0.4, z * 0.1], [x * 0.06, -0.86, z * 0.02]], [0.24, 0.17, 0.13], { sides: 9 }), wood).sole([x * 0.06, -0.86, z * 0.02], (c) => c.add(ball(0.42, 0.26, 0.46, [x * 0.06, -0.92, z * 0.02 - 0.06], 10), wood)) }, b.ground))
    return (m) => {
      step(legs, m, { late: CROSS })
      seat.position.y = m.ride
      seat.rotation.z = -m.lean * 0.05 + Math.sin(m.time * 0.9) * 0.008
      one.position.y = 2.1 + seat.position.y + m.rise * 0.1
      one.rotation.z = -seat.rotation.z * 1.6 + m.say * Math.sin(m.time * 6) * 0.07
    }
  },
}
