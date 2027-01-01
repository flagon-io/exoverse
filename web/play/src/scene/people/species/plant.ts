import { deep, egg, hem, loft, paint, type Species, step, worm } from './kit'

/** A plant that repotted itself. It has no eyes, and faces the light, which is you. */
export const plant: Species = {
  name: 'Petalune', high: 6, wide: 1.6, skins: ['#ffb84a', '#ff7a9a', '#c89aff', '#fff0c8'],
  make(b) {
    const green = paint(b.one(['#5fae5a', '#3f9a7a', '#8ab84a']))
    const pot = b.part([0, 0.4, 0], (c) => {
      const rim = [[1.14, 1.02, 1.02], [1.2, 1.12, 1.12], [1.5, 1.14, 1.14], [1.56, 1.04, 1.04]] as [number, number, number][]
      const soft = { soft: 2, sides: 22 }
      c.add(loft([[0.1, 0.62, 0.62], [0.2, 0.74, 0.74], [1.2, 0.96, 0.96]], soft), b.wear).add(loft(rim, soft), b.wear).ink(hem(rim[1], soft), hem(rim[2], soft)).add(loft([[1.5, 0.94, 0.94], [1.62, 0.8, 0.8]], soft), paint('#5e3727'))
      c.ink([[-0.5, 1.1, -0.82], [-0.34, 0.86, -0.82], [-0.46, 0.66, -0.74]])
    })
    const legs = [-0.36, 0.36].map((x) => b.part([x, 0.55, 0], (c) => { c.shoe([0, -0.14, 0], 1.0, b.trim) }, b.ground))
    const petals = b.one([7, 9, 12])
    const stem = b.part([0, 1.8, 0], (c) => {
      c.add(worm([[0, 0, 0], [0.12, 0.9, 0.12], [-0.05, 1.8, 0.1], [0, 2.6, -0.1]], [0.2, 0.16, 0.15, 0.2], { sides: 10 }), green)
      for (const [k, y, l] of [[-1, 0.7, 1.15], [1, 1.1, 1.3]]) c.add(worm([[k * 0.05, y, 0.1], [k * l * 0.5, y + 0.42, 0], [k * l, y + 0.3, -0.12], [k * l * 1.3, y - 0.1, -0.2]], [0.09, 0.34, 0.3, 0.03], { sides: 8, flat: 0.28 }), green)
    })
    const flower = b.part([0, 2.75, -0.15], (c) => {
      for (let i = 0; i < petals; i++) c.put({ turn: [0, 0, (i / petals) * Math.PI * 2] }, () => c.add(egg({ w: 2.3 / petals + 0.06, h: 0.62, d: 0.14, y: 1.02, soft: 2.2, up: 2.4 }).solid(10, 8), i % 2 ? b.skin : b.dark))
      c.add(egg({ w: 0.72, h: 0.72, d: 0.3, z: -0.08, soft: 2.1, up: 2.1 }).solid(20, 12), paint('#7a4a2e')).add(egg({ w: 0.7, h: 0.7, d: 0.22, z: 0.14, soft: 2.1, up: 2.1 }).solid(16, 8), deep(green, 0.8))
      for (const [x, y] of [[-0.3, 0.3], [0, 0.42], [0.3, 0.3], [-0.16, 0.12], [0.16, 0.12]]) c.add(egg({ w: 0.055, h: 0.055, d: 0.05, y, z: -0.36 + (x * x + y * y) * 0.18 }).solid(8, 6).map((g) => g.translate(x, 0, 0)), paint('#ffd86a'))
      c.mouth([0, -0.2, -0.41], 0.72, 0.16, { thick: 0.08, tongue: b.skin })
    }, stem)
    b.spots = { hand: { on: stem, at: [1.6, 0.85, -0.25], wide: 0.2 } }
    return (m) => {
      step(legs, m)
      pot.rotation.z = -m.lean * 0.1
      pot.position.y = 0.4 + m.ride
      stem.rotation.set(-m.going * 0.1, 0, Math.sin(m.time * 0.9) * 0.06 - Math.sin(m.phase) * 0.12 * m.going)
      flower.rotation.set(Math.sin(m.time * 0.7) * 0.08, Math.sin(m.time * 0.4) * 0.2, Math.sin(m.time * 0.5) * 0.12)
    }
  },
}
