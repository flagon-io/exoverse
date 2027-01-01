import { ball, egg, hem, loft, type Species, worm } from './kit'

/** Seven arms, a wool hat, and a mustache that is two of the arms. It floats, out of habit. */
export const squid: Species = {
  name: 'Octavian', high: 5.8, wide: 1.9, skins: ['#ff8f5c', '#ff7a9a', '#c4e8d8', '#d8c4e8'],
  make(b) {
    const tall = b.some(0.92, 1.12)
    b.part([0, 0, 0], (c) => {
      const h = egg({ w: 1.32, h: 1.5 * tall, d: 1.2, y: 3.95, soft: 2.5, up: 2.7, jaw: (s) => 1 + 0.12 * Math.max(0, -s) })
      c.add(h.solid(28, 16), b.skin)
      for (const k of [-1, 1]) c.eye([k * 0.6, 3.95, -1.23], 0.86, 0.98, { lid: b.some(0.22, 0.38), pupil: [0.42, 0.5] })
      c.mouth([0, 3.0, -1.2], 0.6, -0.1)
      for (const k of [-1, 1]) c.add(worm([[k * 0.06, 3.28, -1.22], [k * 0.55, 3.3, -1.42], [k * 0.98, 3.06, -1.38], [k * 1.26, 3.3, -1.2], [k * 1.12, 3.5, -1.16]], [0.12, 0.2, 0.17, 0.11, 0.03], { sides: 8 }), b.dark)
      const [low, top] = [4.62 + 0.3 * (tall - 1), 5.0 + 0.4 * (tall - 1)]
      c.add(h.shell({ low: () => top - 0.05, off: 0.12, sides: 26 }), b.wear).add(h.shell({ low: () => low, high: () => top, off: 0.2, sides: 26, rows: 3 }), b.trim).ink(h.edge(() => low, 0.21), h.edge(() => top, 0.21))
      c.add(ball(0.46, 0.42, 0.46, [0, 3.95 + 1.5 * tall + 0.24, 0], 12), b.trim)
      for (const [a, y, s] of [[1.2, 3.4, 0.34], [1.5, 3.9, 0.22], [2.4, 3.7, 0.4], [-1.3, 3.6, 0.3], [-2.2, 3.5, 0.36], [3.1, 4.1, 0.3]]) { const [x, u, z] = h.at(a, y, -0.02); c.add(ball(s, s, s * 0.5, [x, u, z], 8), b.dark) }
      const skirt = [[2.5, 1.0, 0.9], [2.56, 1.3, 1.2], [2.8, 1.42, 1.3], [2.95, 1.3, 1.18]] as [number, number, number][]
      c.add(loft(skirt, { soft: 2.4, sides: 26 }), b.skin).ink(hem(skirt[1], { soft: 2.4, sides: 26 }))
    })
    const arms = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2 + 0.2
      const [x, z] = [Math.sin(a), Math.cos(a)]
      const long = b.some(0.86, 1.1)
      return b.part([x * 0.8, 2.75, z * 0.72], (c) => {
        const way = [[0, 0.1, 0], [x * 0.35, -0.8, z * 0.35], [x * 0.3, -1.6 * long, z * 0.3], [x * 0.75, -2.15 * long, z * 0.75], [x * 1.12, -1.8 * long, z * 1.12]] as [number, number, number][]
        c.add(worm(way, [0.36, 0.33, 0.26, 0.2, 0.09], { sides: 9 }), i % 2 ? b.skin : b.skin.clone().lerp(b.dark, 0.3))
        for (const k of [0.75, 1.05, 1.3]) c.add(ball(0.2, 0.2, 0.1, [x * (0.3 - 0.24), -k * long, z * (0.3 - 0.24)], 7), b.light)
      })
    })
    b.spots = { hand: { on: arms[2], at: [Math.sin(2) * 1.1, -1.72, Math.cos(2) * 1.1], wide: 0.4 }, given: { hat: { on: b.body, at: [0, 4.7, 0], wide: 1.36 } } }
    return (m) => {
      arms.forEach((o, i) => o.rotation.set(Math.sin(m.time * 1.9 + i * 0.9) * 0.16 + m.going * 0.45, 0, Math.cos(m.time * 1.9 + i * 1.7) * 0.16))
      b.body.position.y = 0.12 + Math.sin(m.time * 1.8) * 0.14 + m.going * 0.2
      b.body.rotation.x = -m.going * 0.14
      b.body.scale.setScalar(1 + m.say * Math.sin(m.time * 13) * 0.02)
    }
  },
}
