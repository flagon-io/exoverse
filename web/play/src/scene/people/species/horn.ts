import { ball, block, deep, hem, INK, loft, paint, plate, type Species, WHITE, worm, step } from './kit'
import { CROSS } from './gait'

/** All ear, or all mouth: it has not said. What it hears goes in a drawer. It has no eyes, and hears you blink. */
export const horn: Species = {
  name: 'Gramaphon', high: 6.6, wide: 1.7, skins: ['#e8b84a', '#c87a4a', '#8ab8a8', '#b88ac8'],
  make(b) {
    const [wood, brass] = [b.wear, paint('#ffd86a')]
    b.part([0, 0, 0], (c) => {
      // a cabinet, with whatever was said to it in the drawers
      c.add(block(2.1, 1.9, 1.6, [0, 2.15, 0], { soft: 7, bevel: 0.1 }), wood).add(block(2.4, 0.24, 1.9, [0, 3.15, 0], { soft: 7, bevel: 0.07 }), b.trim).add(block(2.3, 0.2, 1.8, [0, 1.2, 0], { soft: 7, bevel: 0.06 }), b.trim)
      for (const [i, y] of [2.68, 2.12].entries()) c.add(plate(1.7, 0.46, [0, y, -0.86], { soft: 8, deep: 0.14 }), deep(wood, i ? 0.8 : 0.9)).add(ball(0.18, 0.18, 0.18, [i ? 0.4 : 0.36, y, -0.93], 8), brass).add(ball(0.18, 0.18, 0.18, [i ? -0.4 : -0.36, y, -0.93], 8), brass)
      c.add(plate(0.5, 0.34, [0, 1.6, -0.84], { soft: 6, deep: 0.1 }), WHITE).ink([[-0.16, 1.6, -0.85], [0.16, 1.6, -0.85]])
    })
    // one drawer never quite shuts. That is the tongue
    const drawer = b.part([0, 1.62, -0.5], (c) => { c.add(block(1.6, 0.42, 0.9, [0, 0, 0], { soft: 8, bevel: 0.04 }), deep(wood, 0.7)).add(plate(1.7, 0.48, [0, 0, -0.48], { soft: 8, deep: 0.14 }), deep(wood, 0.85)).add(ball(0.2, 0.2, 0.2, [0, 0, -0.56], 8), brass); for (const [x, t] of [[-0.4, 0.2], [0.1, -0.1], [0.45, 0.15]]) c.put({ x, y: 0.26, turn: [0, 0, t] }, () => c.add(block(0.44, 0.34, 0.03, [0, 0, 0], { soft: 8, bevel: 0.01 }), WHITE)) })
    const crank = b.part([1.1, 2.3, 0], (c) => { c.add(worm([[0, 0, 0], [0.4, 0, 0], [0.45, -0.5, 0], [0.8, -0.55, 0]], [0.07, 0.07], { sides: 7 }), brass).add(ball(0.26, 0.26, 0.26, [0.85, -0.55, 0], 9), paint('#d5402f')) })
    const bell_ = b.some(0.85, 1.15)
    const head = b.part([0, 3.25, 0.2], (c) => {
      c.add(worm([[0, -0.1, 0], [0, 0.5, 0.4], [0, 1.3, 0.5], [0, 1.9, 0.1]], [0.2, 0.2, 0.24, 0.42], { sides: 14 }), b.skin)
      // the bell, open to the front, with a dark inside
      c.put({ y: 1.9, z: 0.15, turn: [-Math.PI / 2 + 0.12, 0, 0] }, () => {
        const round = { soft: 2, sides: 26 }
        const bell = [[0, 0.4, 0.4], [0.5, 0.56, 0.56], [0.95, 0.95, 0.95], [1.25, 1.5 * bell_, 1.5 * bell_], [1.3, 1.62 * bell_, 1.62 * bell_]] as [number, number, number][]
        c.add(loft(bell, { ...round, open: true, thick: 0.07 }), b.skin).ink(hem(bell[4], round))
        c.add(loft([[0.2, 0.3, 0.3], [0.5, 0.42, 0.42], [0.95, 0.82, 0.82], [1.24, 1.34 * bell_, 1.34 * bell_]], { ...round, open: true, thick: 0.03 }), deep(b.skin, 0.55)).add(loft([[0.3, 0.4, 0.4], [0.34, 0.4, 0.4]], round), INK)
      })
    })
    const legs = [[-0.8, -0.55], [0.8, 0.55], [0.8, -0.55], [-0.8, 0.55]].map(([x, z]) => b.part([x, 1.15, z], (c) => { c.add(worm([[0, 0, 0], [x * 0.3, -0.35, z * 0.3], [x * 0.1, -0.85, z * 0.1]], [0.24, 0.19, 0.12], { sides: 9 }), deep(wood, 0.7)).sole([x * 0.1, -0.88, z * 0.1], (c) => c.add(ball(0.42, 0.34, 0.46, [x * 0.1, -0.96, z * 0.1 - 0.05], 9), b.trim)) }, b.ground))
    // it is a horn, and needs none: only the hat, on the upper edge of the bell
    b.spots.given = { hat: { on: head, at: [0, 1.86 + 1.52 * bell_, -0.86], wide: 0.42 } }
    return (m) => {
      step(legs, m, { late: CROSS })
      b.body.position.y = m.ride
      const loud = m.say * Math.abs(Math.sin(m.time * 9))
      drawer.position.z = -0.5 - loud * 0.3 - m.going * 0.1
      crank.rotation.x += m.seconds * (0.5 + m.speed * 1.2 + m.say * 5)
      head.scale.set(1 + loud * 0.09, 1 + loud * 0.09, 1 - loud * 0.12)
      head.rotation.set(Math.sin(m.time * 0.7) * 0.05, Math.sin(m.time * 0.8) * 0.28, Math.sin(m.time * 0.45) * 0.24)
    }
  },
}
