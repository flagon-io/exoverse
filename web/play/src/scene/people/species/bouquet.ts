import { deep, hem, loft, plate, type Species, worm, step } from './kit'
import { THIRDS } from './gait'

/** Some eyes in a bucket. They vote on where to look. */
export const bouquet: Species = {
  name: 'Florum', high: 5.6, wide: 1.6, skins: ['#ff8aa0', '#7ad0c0', '#c0a0ff', '#ffc070'],
  make(b) {
    const many = 5 + Math.floor(b.roll() * 5)
    const round = { soft: 2, sides: 24 }
    const pail = b.part([0, 0.3, 0], (c) => {
      c.add(loft([[0, 0.72, 0.72], [0.08, 0.82, 0.82], [1.5, 1.12, 1.12]], round), b.wear).add(loft([[1.44, 1.14, 1.14], [1.5, 1.22, 1.22], [1.62, 1.22, 1.22], [1.66, 1.12, 1.12]], round), b.trim).ink(hem([1.0, 1.02, 1.02], round), hem([0.45, 0.91, 0.91], round), hem([1.5, 1.23, 1.23], round))
      c.add(plate(0.9, 0.6, [0, 0.72, -1.06], { soft: 4, deep: 0.3 }), deep(b.wear, 0.75)).mouth([0, 0.72, -1.09], 0.6, 0.08)
      c.add(worm(Array.from({ length: 9 }, (_, i): [number, number, number] => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 1.24, 1.5 - Math.sin(a) * 0.5, 0.35 + Math.sin(a) * 1.15] }), [0.06, 0.06], { sides: 6 }), b.dark)
    })
    const stalks = Array.from({ length: many }, (_, i) => {
      const a = i ? (i / (many - 1)) * Math.PI * 2 : 0
      const r = i ? 0.55 : 0
      const [x, z, up, size] = [Math.sin(a) * r, Math.cos(a) * r, i ? b.some(1.3, 2.5) : 3, b.some(0.36, 0.62)]
      const color = i % 3 ? b.skin : b.dark
      return b.part([x, 1.7, z], (c) => {
        const [tx, tz] = [x * 1.9, z * 1.2]
        c.add(worm([[0, -0.3, 0], [tx * 0.25, up * 0.5, tz * 0.3], [tx, up, tz]], [0.2, 0.14, 0.13], { sides: 8 }), color)
        c.add(loft([[-size * 0.72, size * 0.5, size * 0.4], [-size * 0.4, size * 0.68, size * 0.5], [size * 0.4, size * 0.68, size * 0.5], [size * 0.72, size * 0.46, size * 0.36]], { soft: 2.3, sides: 14 }).map((g) => g.translate(tx, up + size * 0.5, tz)), color)
        c.eye([tx, up + size * 0.5, tz - size * 0.52], size * 1.05, size * 1.1, { lid: b.one([0, 0.2, 0.45, 0.3]), soft: 2.2, skin: color })
      })
    })
    const legs = [[-0.5, -0.3], [0.5, -0.3], [0, 0.5]].map(([x, z]) => b.part([x, 0.45, z], (c) => { c.shoe([0, -0.12, 0], 0.92, b.trim) }, b.ground))
    return (m) => {
      step(legs, m, { late: THIRDS })
      pail.rotation.z = -m.lean * 0.08
      b.body.position.y = m.ride
      stalks.forEach((s, i) => s.rotation.set(Math.sin(m.time * 0.9 + i * 1.3) * 0.08 + m.going * 0.12, Math.sin(m.time * 0.5 + i * 2.2) * 0.3, Math.sin(m.time * 0.8 + i * 1.9) * 0.09 + m.say * Math.sin(m.time * 7 + i) * 0.05))
    }
  },
}
