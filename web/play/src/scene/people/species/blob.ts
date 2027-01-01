import { ball, block, egg, hem, loft, slab, type Species, WHITE, worm, hop } from './kit'

/** Spilled, and stood up again. The eye is where it looks from, the mouth is where that ended up, and the tie holds the two together. */
export const blob: Species = {
  name: 'Oozlet', high: 4.8, wide: 1.8, skins: ['#7ac8ff', '#ff9a6a', '#8fd66a', '#ffd05c'],
  make(b) {
    const [fat, tall] = [b.some(0.88, 1.15), b.some(0.92, 1.1)]
    const soft = { soft: 2.2, sides: 28 }
    const pool = b.part([0, 0, 0], (c) => {
      const edge = [[0.02, 1.74, 1.6, 0.1], [0.14, 1.84, 1.7, 0.1], [0.34, 1.62, 1.5, 0.1]] as [number, number, number, number][]
      c.add(loft([...edge, [0.7, 1.3 * fat, 1.2 * fat, 0.12], [1.5, 1.14 * fat, 1.08 * fat, 0.2], [2.1, 0.92 * fat, 0.9 * fat, 0.32]], soft), b.skin)
      // it got further on some sides than on others
      for (const [x, z, r] of [[-1.6, -0.7, 0.8], [1.5, 0.7, 1], [0.9, -1.25, 0.6], [-1.1, 1.3, 0.9]]) c.add(ball(r * 1.3, 0.3, r, [x, 0.14, z], 12), b.skin)
      c.add(ball(0.5, 0.2, 0.42, [-2.15, 0.1, -1.0], 9), b.skin)
      const y = 1.0
      c.mouth([0.06, y, -1.16 * fat], 1.25, b.one([0.12, -0.1, 0.03]), { thick: 0.1, crooked: 0.06, open: 0.36 }).add(slab([[0.2, y - 0.02], [0.48, y - 0.02], [0.43, y - 0.3], [0.25, y - 0.27]], -1.24 * fat, 0.08), WHITE)
      for (const [x, y, r] of [[0.95, 0.5, 0.3], [-0.98, 1.3, 0.34], [-0.8, 0.86, 0.2]]) c.add(ball(r, r, 0.14, [x, y, -1.02 * fat + Math.abs(x) * 0.2], 10), b.dark)
      // the pen that somebody lost in it
      c.put({ x: 1.0, y: 0.7, z: 0.9, turn: [0.5, 0, -0.6] }, () => c.add(worm([[0, 0, 0], [0, 0.9, 0]], [0.07, 0.07], { sides: 7 }), b.trim).add(ball(0.18, 0.2, 0.18, [0, 0.92, 0], 7), b.wear))
    })
    const top = b.part([0, 1.9, 0.3], (c) => {
      c.add(worm([[0, -0.3, 0], [0, 0.7, 0.24], [0, 1.6 * tall, 0.14], [0, 2.1 * tall, -0.5]], [0.96 * fat, 0.66 * fat, 0.66, 0.74], { sides: 18, steps: 8 }), b.skin)
      c.add(egg({ w: 0.98, h: 0.88, d: 0.84, y: 1.86 * tall, z: -0.72, soft: 2.3, up: 2.3 }).solid(22, 14), b.skin)
      c.eye([0, 1.9 * tall, -1.6], 1.16, 1.1, { lid: b.some(0.2, 0.42), pupil: [0.36, 0.44], soft: 2.2 })
      // about to drop
      c.add(worm([[0.5, 1.5 * tall, -0.9], [0.56, 0.95 * tall, -0.96], [0.56, 0.75 * tall, -0.96]], [0.24, 0.11, 0.17], { sides: 9 }), b.skin)
      const tie = [[0.36, 0.74 * fat, 0.74 * fat, 0.16], [0.56, 0.71 * fat, 0.71 * fat, 0.2]] as [number, number, number, number][]
      c.add(loft(tie, soft), b.wear).ink(hem(tie[0], soft), hem(tie[1], soft))
      c.put({ y: 0.42, z: -0.62 * fat, turn: [0.42, 0, 0.06] }, () => c.add(block(0.32, 0.28, 0.18), b.wear).add(slab([[-0.13, -0.1], [0.13, -0.1], [0.27, -0.72], [0, -0.98], [-0.27, -0.72]], -0.08, 0.1), b.wear).add(slab([[-0.19, -0.36], [0.19, -0.24], [0.22, -0.4], [-0.22, -0.54]], -0.1, 0.05), b.trim).ink([[-0.13, -0.1, -0.09], [-0.27, -0.72, -0.09], [0, -0.98, -0.09], [0.27, -0.72, -0.09], [0.13, -0.1, -0.09]]))
    })
    b.spots.given = { hand: { on: top, at: [1.05 * fat, 0.1, -1.0], wide: 0.36 } }
    b.spots.hat = { on: top, at: [0, 2.62 * tall, -0.56], wide: 0.6 }
    return (m) => {
      // it pours itself forward, and catches up
      const { f } = hop(m, 0.6)
      const pour = Math.max(-1, Math.min(1, -f * 1.6))
      pool.position.z = -f * 0.6
      const say = m.say * Math.sin(m.time * 13)
      pool.scale.set(1 - pour * 0.08, 1 - pour * 0.1 + say * 0.03, 1 + pour * 0.16)
      top.rotation.set(-pour * 0.26 + Math.sin(m.time * 1.1) * 0.03, Math.sin(m.time * 0.6) * 0.14, Math.sin(m.time * 0.9) * 0.06)
      top.scale.set(1 - pour * 0.04, 1 + pour * 0.1 + Math.sin(m.time * 2.1) * 0.02 + say * 0.02, 1)
    }
  },
}
