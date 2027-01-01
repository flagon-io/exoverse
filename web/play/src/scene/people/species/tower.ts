import { ball, deep, egg, hem, loft, type Species, step, worm } from './kit'
import { arms } from '@/scene/people/species/folk/kin'

/** Fourteen feet, and nearly all of it neck. Five eyes, all around, and a scarf that took a whole winter. */
export const tower: Species = {
  name: 'Periscan', high: 13.6, wide: 1.6, skins: ['#e8c890', '#90c8d8', '#d890a8', '#a8d890'],
  make(b) {
    const round = { soft: 2.1, sides: 20 }
    // shoulders like a coat hanger, and what the jumper was knitted for
    b.part([0, 0, 0], (c) => {
      const jumper = [[1.0, 1.12, 0.92], [1.08, 1.28, 1.04], [1.25, 1.32, 1.08], [2.0, 1.26, 1.02], [2.9, 1.2, 0.86], [3.35, 0.95, 0.7], [3.62, 0.5, 0.48]] as [number, number, number][]
      c.add(loft(jumper, { soft: 2.5, sides: 24 }), b.wear).ink(hem(jumper[1], { soft: 2.5, sides: 24 }))
      for (const y of [1.55, 2.3]) c.add(loft([[y - 0.02, 1.2, 0.98], [y, 1.31, 1.07], [y + 0.32, 1.29, 1.05], [y + 0.34, 1.2, 0.98]], { soft: 2.5, sides: 24 }), b.trim)
      c.add(egg({ w: 1.05, h: 0.5, d: 0.88, y: 1.05, soft: 2.4 }).solid(20, 8), deep(b.wear, 0.6))
    })
    const hands = [-1, 1].map((k) => b.part([k * 1.02, 3.12, 0], (c) => c.arm([[0, 0, 0], [k * 0.52, -0.55, 0.06], [k * 0.62, -1.3, -0.1], [k * 0.5, -1.85, -0.42]], 0.24, b.wear, { side: k, size: 0.95, cuff: b.trim })))
    const lean = b.some(0.62, 0.95) * (b.roll() < 0.5 ? -1 : 1)
    const neck = b.part([0, 2.6, 0], (c) => {
      // looks around one corner while it stands behind another
      const at = (y: number) => [Math.sin(y * 0.62) * lean, Math.cos(y * 0.5) * 0.3 - 0.3]
      c.add(worm([0, 1, 2, 3, 4, 5, 6, 7, 7.8, 8.6].map((y) => [at(y)[0], y, at(y)[1]]), [0.6, 0.44, 0.4, 0.4, 0.5], { sides: 14, steps: 22 }), b.skin)
      for (let i = 0; i < 11; i++) { const y = 1.0 + i * 0.47; const r = 0.76 - i * 0.02; c.put({ x: at(y)[0], y, z: at(y)[1], turn: [0, 0, -Math.cos(y * 0.62) * 0.62 * lean] }, () => c.add(loft([[-0.27, r * 0.8, r * 0.8], [-0.12, r, r], [0.14, r, r], [0.29, r * 0.8, r * 0.8]], { soft: 2.1, sides: 14 }), i % 2 ? b.wear : b.trim)) }
      const y = 6.35
      c.put({ x: at(y)[0], y, z: at(y)[1] }, () => c.add(loft([[-0.2, 0.52, 0.52], [-0.12, 0.62, 0.62], [0.12, 0.62, 0.62], [0.2, 0.5, 0.5]], { soft: 2, sides: 14 }), deep(b.wear, 0.8)))
    })
    const head = b.part([Math.sin(5.33) * lean, 11.0, -0.4], (c) => {
      c.add(loft([[-0.1, 0.5, 0.5], [0.12, 0.92, 0.92], [0.5, 1.04, 1.04], [1.3, 1.02, 1.02], [1.55, 0.8, 0.8]], round), b.skin)
      for (let i = 0; i < 5; i++) c.put({ turn: [0, (i / 5) * 6.283, 0] }, () => c.eye([0, 0.9, -1.04], 0.86, 0.82, { lid: [0.12, 0.3, 0.42, 0.42, 0.3][i], soft: 2.3 }))
      c.mouth([0, 0.24, -0.98], 0.5, 0.1)
      // a roof, against the birds
      const roof = [[1.46, 1.3, 1.3], [1.54, 1.36, 1.36], [2.1, 0.5, 0.5], [2.3, 0.16, 0.16]] as [number, number, number][]
      c.add(loft(roof, round), b.wear).ink(hem(roof[1], round)).add(ball(0.42, 0.42, 0.42, [0, 2.46, 0], 10), b.trim)
    }, b.body)
    b.spots.given = { hat: { on: head, at: [0, 2.6, 0], wide: 0.5 }, hand: { on: hands[1], at: [0.5, -2.2, -0.6], wide: 0.34 } }
    const legs = [-0.6, 0.6].map((x) => b.part([x, 1.15, 0], (c) => { c.add(loft([[-0.7, 0.2, 0.2], [0, 0.28, 0.28]], { soft: 2.2, sides: 10 }), b.skin); c.shoe([0, -0.74, 0], 1.25, b.dark) }, b.ground))
    return (m) => {
      step(legs, m)
      arms(hands, m, { swing: 0.35 })
      b.body.position.y = m.ride
      const [x, z] = [Math.sin(m.phase * 2) * 0.02 * m.going - 0.02 * m.going, Math.sin(m.time * 0.6) * 0.035 + Math.sin(m.phase - 0.8) * 0.04 * m.going]
      neck.rotation.set(x, 0, z)
      head.position.set(Math.sin(5.33) * lean - 8.4 * Math.sin(z), 2.6 + 8.4 * Math.cos(z), 8.4 * Math.sin(x) - 0.4)
      head.rotation.set(m.say * Math.sin(m.time * 6) * 0.05, Math.sin(m.time * 0.4) * 0.3, z * 1.6)
    }
  },
}
