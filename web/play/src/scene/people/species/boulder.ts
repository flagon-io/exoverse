import { ball, egg, paint, type Species, worm, step } from './kit'

/** A hill that got up. All face, on its knuckles, and slow about it. Something has nested on top, rent free. */
export const boulder: Species = {
  name: 'Cairnling', high: 10.5, wide: 3.6, skins: ['#9a96a8', '#b08a72', '#7a9490', '#c8b890'],
  make(b) {
    const moss = paint(b.one(['#7fae4e', '#c9a83a', '#5a9a8a', '#e8eef4', '#b8607a']))
    const [broad, tall] = [b.some(0.88, 1.14), b.some(0.9, 1.1)]
    const rock = (w: number, h: number, d: number, soft = 3.4) => egg({ w, h, d, soft, up: 3, jaw: (s) => 1 + 0.12 * Math.sin(s * 5 + w) }).solid(9, 7).map((g) => { const f = g.toNonIndexed(); f.computeVertexNormals(); return f })
    const rest = b.part([0, 1.6, 0], (c) => {
      c.put({ y: 4.7, z: 0.25, turn: [0.06, 0.25, 0.06] }, () => c.add(rock(2.5 * broad, 3.5 * tall, 2.0), b.skin))
      // the ledge that it looks out from under
      c.put({ y: 5.75, z: -1.35, turn: [0.12, 0, -0.03] }, () => c.add(rock(2.2, 0.5, 1.0), b.skin))
      c.add(worm([[-1.95, 5.75, -2.2], [-1.0, 6.05, -2.5], [-0.25, 5.85, -2.5]], [0.2, 0.34, 0.14], { sides: 8 }), moss).add(worm([[0.25, 5.85, -2.5], [1.0, 6.2, -2.5], [1.95, 5.9, -2.2]], [0.14, 0.34, 0.2], { sides: 8 }), moss)
      for (const k of [-1, 1]) c.eye([k * 0.98, 4.72, -2.0], 1.05, 0.95, { lid: k > 0 ? 0.36 : 0.22, pupil: [0.4, 0.46] })
      c.put({ y: 3.6, z: -1.9, turn: [0.2, 0.3, 0] }, () => c.add(rock(0.62, 0.62, 0.6), b.dark))
      c.ink([[-1.5, 7.2, -1.5], [-1.1, 6.6, -1.78], [-1.3, 6.3, -1.8]])
      c.add(egg({ w: 1.75, h: 0.42, d: 1.45, y: 8.05, z: 0.2, soft: 2.6 }).solid(18, 8), moss)
      for (const [x, y, z, s] of [[-1.5, 7.5, -0.7, 0.8], [1.4, 7.6, -0.8, 0.9], [0.1, 7.75, -1.3, 0.7]]) c.add(ball(s, s * 1.1, s * 0.7, [x, y, z], 9), moss)
      c.add(ball(1.5, 0.55, 1.4, [0.5, 8.5, 0.1], 10), paint('#8a5a3c'))
      // the tenant
      c.add(egg({ w: 0.4, h: 0.44, d: 0.44, y: 8.95, z: 0.05 }).solid(14, 9).map((g) => g.translate(0.5, 0, 0)), b.wear).add(worm([[0.5, 8.95, -0.35], [0.5, 8.9, -0.75]], [0.13, 0.02], { sides: 6, steps: 3 }), paint('#ffb03a'))
      for (const k of [-1, 1]) c.eye([0.5 + k * 0.17, 9.08, -0.42], 0.24, 0.26, {})
      c.add(worm([[-0.9, 8.0, 0.2], [-1.0, 8.8, 0.2], [-1.4, 9.2, 0.3]], [0.13, 0.09, 0.03], { sides: 6 }), paint('#6b4030')).add(ball(0.8, 0.5, 0.5, [-1.4, 9.25, 0.3], 8), moss)
    })
    const jaw = b.part([0, 3.6, -0.55], (c) => { c.add(rock(2.3, 0.85, 1.75), b.skin); for (const x of [-1.2, -0.4, 0.5, 1.3]) c.put({ x, y: 0.9, z: -1.25 }, () => c.add(rock(0.22, 0.3, 0.2), b.light)) }, rest)
    jaw.position.y = 2.1
    const arms = [-1, 1].map((k) => b.part([k * 2.5, 7.0, 0], (c) => {
      c.put({ x: k * 0.4, y: -1.2, turn: [0, 0, k * 0.2] }, () => c.add(rock(0.8, 1.5, 0.85), b.dark))
      c.put({ x: k * 0.75, y: -4.1, z: -0.4 }, () => c.add(rock(0.98, 1.75, 1.0), b.skin))
      for (const f of [-0.6, 0, 0.6]) c.put({ x: k * 0.6, y: -6.45, z: -0.5 + f }, () => c.add(rock(0.42, 0.55, 0.3), b.dark))
    }))
    const legs = [-1.1, 1.1].map((x) => b.part([x, 2.2, 0.5], (c) => { c.sole([0, -1.4, 0], (c) => c.put({ y: -1.55, z: -0.15 }, () => c.add(rock(0.95, 0.65, 1.2), b.dark))); c.put({ y: -0.6 }, () => c.add(rock(0.7, 0.8, 0.75), b.skin)) }, b.ground))
    b.spots = { hand: { on: arms[1], at: [0.6, -6.4, -1.0], wide: 0.5 } }
    return (m) => {
      const pace = m.phase
      step(legs, m)
      arms.forEach((a, i) => (a.rotation.x = -Math.sin(pace + i * Math.PI) * 0.24 * m.going))
      rest.position.y = 1.6 + m.ride + Math.sin(m.time * 0.8) * 0.05
      rest.rotation.z = -m.lean * 0.05
      jaw.position.y = 2.1 - m.say * Math.abs(Math.sin(m.time * 5)) * 0.32
    }
  },
}
