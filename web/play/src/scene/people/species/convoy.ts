import { egg, hem, loft, paint, type Species, worm, step } from './kit'

/** Ten legs in ten shoes. It bought them one at a time. */
export const convoy: Species = {
  name: 'Centipal', high: 4.6, wide: 2.4, skins: ['#8fd66a', '#ff8fa8', '#ffb84a', '#9ac8d8'],
  make(b) {
    const pairs = b.one([4, 5, 5, 6])
    const shoes = ['#d5402f', '#fffdf4', '#35b8ae', '#ffd84a', '#5a46a0', '#ff9a4a', '#2f3440']
    const segments = Array.from({ length: pairs }, (_, i) => b.part([0, 1.35, -0.9 + i * 0.95], (c) => {
      const r = 0.82 - Math.abs(i - 1.5) * 0.06
      c.add(egg({ w: r, h: r * 0.92, d: 0.62, soft: 2.5, up: 2.5 }).solid(20, 12), i % 2 ? b.dark : b.skin)
      if (i === 2) c.add(loft([[0.66, 0.5, 0.3], [0.74, 0.62, 0.42], [1.06, 0.6, 0.4], [1.12, 0.5, 0.3]]), b.wear).ink([[-0.3, 1.12, 0], [0, 1.32, 0], [0.3, 1.12, 0]])
    }))
    b.part([0, 0.2, 0.5], (c) => { c.add(worm([[0, 0, 0], [0, 0.3, 0.6], [0, 0.95, 0.7]], [0.24, 0.16, 0.05], { sides: 8 }), b.dark) }, segments.at(-1))
    const legs = segments.flatMap((_, i) => [-1, 1].map((k) => b.part([k * 0.62, 1.05, -0.9 + i * 0.95], (c) => { c.add(worm([[0, 0.1, 0], [k * 0.22, -0.3, 0], [k * 0.22, -0.72, 0]], [0.15, 0.13, 0.12], { sides: 8 }), b.dark); c.shoe([k * 0.22, -0.72, 0], 0.92, paint(b.one(shoes))) }, b.ground)))
    const front = b.part([0, 1.5, -1.3], (c) => {
      c.add(worm([[0, -0.2, 0.3], [0, 0.6, -0.35], [0, 1.4, -0.3]], [0.72, 0.62, 0.5], { sides: 16 }), b.skin)
      c.add(egg({ w: 0.86, h: 0.72, d: 0.66, y: 2.0, z: -0.4, soft: 2.8, up: 2.6 }).solid(24, 14), b.skin)
      for (const k of [-1, 1]) {
        c.eye([k * 0.38, 2.14, -1.09], 0.62, 0.66, { lid: 0.24, tilt: -k * 0.08 })
        c.add(worm([[k * 0.4, 2.6, -0.4], [k * 0.6, 3.05, -0.5], [k * 0.95, 3.12, -0.6]], [0.09, 0.07, 0.14], { sides: 7 }), b.dark)
      }
      c.mouth([0, 1.62, -1.03], 0.7, b.one([0.12, -0.08]))
      const scarf = [[1.02, 0.6, 0.6, -0.34], [1.08, 0.72, 0.72, -0.34], [1.34, 0.68, 0.68, -0.34], [1.4, 0.56, 0.56, -0.34]] as [number, number, number, number][]
      c.add(loft(scarf, { soft: 2.3 }), b.wear).ink(hem(scarf[1], { soft: 2.3 })).add(worm([[0.4, 1.2, -0.95], [0.5, 0.7, -1.12], [0.46, 0.2, -1.14]], [0.14, 0.17, 0.19], { sides: 8, flat: 0.5 }), b.wear)
    })
    b.spots.hat = { on: front, at: [0, 2.64, -0.4], wide: 0.58 }
    // from the back to the front, like a rumor
    const late = legs.map((_, i) => (i % 2) / 2 + Math.floor(i / 2) * 0.15)
    return (m) => {
      segments.forEach((s, i) => { s.position.y = 1.35 + Math.sin(m.phase * 2 - i * 0.9) * 0.05 * m.going + Math.sin(m.time * 1.7 - i * 0.8) * 0.02; s.position.x = Math.sin(m.phase - i * 0.7) * 0.12 * m.going })
      step(legs, m, { late })
      front.rotation.set(0, Math.sin(m.time * 0.6) * 0.2, Math.sin(m.phase) * 0.06 * m.going + m.say * Math.sin(m.time * 6) * 0.05)
    }
  },
}
