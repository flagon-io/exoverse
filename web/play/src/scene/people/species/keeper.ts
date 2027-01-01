import { ball, deep, egg, hem, loft, paint, plate, type Species, worm } from './kit'

/** A cardigan that somebody lost, and whoever moved into it: one glove for each hand, and no two of them a pair. */
export const keeper: Species = {
  name: 'Quadrim', high: 8, wide: 2, skins: ['#a9c4b8', '#c8b8d8', '#d8c8a0'],
  make(b) {
    b.part([0, 0, 0], (c) => {
      const wool = [[0, 1.36, 1.14], [0.1, 1.46, 1.24], [0.4, 1.48, 1.26], [0.46, 1.38, 1.16], [1.8, 1.34, 1.1], [3.0, 1.16, 0.94], [4.0, 0.98, 0.78], [4.5, 0.66, 0.56], [4.7, 0.42, 0.42]] as [number, number, number][]
      c.add(loft(wool, { sides: 26 }), b.wear).ink(hem(wool[2], { sides: 26 }), [[0.05, 4.4, -0.66], [0.05, 3.0, -0.97], [0.05, 1.8, -1.13], [0.05, 0.45, -1.2]])
      for (const y of [0.95, 1.75, 2.55, 3.35, 4.05]) c.add(plate(0.27, 0.27, [-0.16, y, -1.2 + Math.max(0, y - 1.4) * 0.145], { soft: 2, deep: 0.14, sides: 12 }), paint(y === 2.55 ? '#d5402f' : '#ffd84a'))
      for (const k of [-1, 1]) c.add(plate(0.8, 0.7, [k * 0.76, 1.1, -1.12], { soft: 4, deep: 0.2 }), deep(b.wear, 0.82)).ink([[k * 0.76 - 0.4, 1.36, -1.13], [k * 0.76 + 0.4, 1.36, -1.13]])
      // what did not fit into the pockets
      c.add(plate(0.2, 0.5, [0.62, 1.55, -1.02], { soft: 2.4 }), paint('#7cc8ff')).add(plate(0.14, 0.7, [0.88, 1.6, -1.0], { soft: 3 }), paint('#ffb04d'))
      const roll = [[4.42, 0.6, 0.56], [4.48, 0.68, 0.64], [4.86, 0.6, 0.56], [4.92, 0.48, 0.44]] as [number, number, number][]
      c.add(loft(roll, { soft: 2.4, sides: 20 }), deep(b.wear, 0.82)).ink(hem(roll[1], { soft: 2.4 }))
      c.add(worm([[0, 4.6, 0], [0, 5.3, 0.12], [0, 6.1, -0.05]], [0.27, 0.24, 0.28], { sides: 12 }), b.skin)
    })
    const [shift, pair] = [Math.floor(b.roll() * 4), ['#d5402f', '#35b8ae', '#ffb04d', '#7cc8ff']]
    const gloves = pair.map((_, i) => pair[(i + shift) % 4])
    const bun = b.some(0.7, 1.25)
    const arms = [[-1, 3.85], [1, 3.85], [-1, 2.9], [1, 2.9]].map(([k, y], i) => b.part([k * 0.92, y, 0], (c) => {
      const low = i > 1
      c.arm([[0, 0, 0], [k * 0.62, -0.34, 0], [k * (low ? 0.6 : 0.95), -0.62, -0.5], [k * (low ? 0.12 : 0.72), -0.45, -1.15]], 0.2, b.wear, { side: k, size: 0.95, hand: paint(gloves[i]), cuff: paint(gloves[i]) })
    }))
    const head = b.part([0, 6, -0.1], (c) => {
      c.add(egg({ w: 1.16, h: 0.86, d: 0.88, y: 0.78, soft: 2.8, up: 2.5, jaw: (s) => 1 + 0.1 * Math.max(0, -s) }).solid(28, 14), b.skin)
      // three lenses on one frame, since one of them was handed in alone
      for (const [x, y, r, l] of [[-0.56, 0.86, 0.84, 0.22], [0.56, 0.86, 0.84, 0.3], [0, 1.52, 0.62, 0.1]]) {
        c.add(plate(r + 0.2, r + 0.2, [x, y, -0.96], { soft: 2, deep: 0.3 }), paint(y > 1 ? '#35b8ae' : '#d5402f')).ink(Array.from({ length: 21 }, (_, i) => [x + Math.sin(i * 0.31416) * (r / 2 + 0.1), y + Math.cos(i * 0.31416) * (r / 2 + 0.1), -0.97]))
        c.eye([x, y, -1.02], r - 0.08, r - 0.08, { soft: 2, lid: l, pupil: [0.38, 0.42] })
      }
      c.mouth([0.06, 0.2, -0.86], 0.86, -0.04, { crooked: 0.04 })
      // hair, and what it is held up with
      c.add(ball(0.86, 0.66, 0.8, [0, 1.78, 0.32], 12), b.dark).add(ball(0.5 * bun, 0.44 * bun, 0.5 * bun, [0.06, 1.9 + 0.22 * bun, 0.36], 10), b.dark)
      for (const [x, col] of [[-0.5, '#ffd84a'], [0.45, '#35b8ae']] as const) c.add(worm([[x * 1.2, 1.45, 0.25], [-x * 1.5, 2.35, 0.35]], [0.06, 0.06], { sides: 6 }), paint(col))
      for (const k of [-1, 1]) c.add(ball(0.24, 0.42, 0.34, [k * 1.2, 0.8, 0.05], 10), b.dark)
    })
    b.spots = { hand: { on: arms[1], at: [0.72, -1.0, -1.3], wide: 0.3 } }
    return (m) => {
      arms.forEach((a, i) => a.rotation.set(Math.sin(m.time * 1.3 + i * 1.7) * 0.1 + m.say * Math.sin(m.time * 6 + i * 2) * 0.16, 0, Math.sin(m.time * 0.9 + i) * 0.05))
      head.position.x = Math.sin(m.time * 0.6) * 0.1
      head.rotation.set(0.04 + Math.sin(m.time * 0.8) * 0.04, Math.sin(m.time * 0.45) * 0.25, Math.sin(m.time * 0.6) * 0.09)
      b.body.rotation.z = -m.lean * 0.04
      b.body.position.y = m.rise * 0.07
    }
  },
}
