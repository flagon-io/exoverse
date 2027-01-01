import { egg, hem, loft, plate, type Species, worm, hop } from './kit'

/** One leg, and that one is a spring. It never quite stands still. */
export const spring: Species = {
  name: 'Sproing', high: 6, wide: 1.1, skins: ['#ffd05c', '#6adbb8', '#ff9ac2', '#9ab8ff'],
  make(b) {
    const coil = b.part([0, 0, 0], (c) => {
      c.add(worm(Array.from({ length: 30 }, (_, i) => { const [a, k] = [(i / 29) * 7 * Math.PI, i / 29]; return [Math.sin(a) * (0.4 + k * 0.12), 0.38 + k * 1.6, Math.cos(a) * (0.4 + k * 0.12)] as [number, number, number] }), [0.12, 0.12], { sides: 7, steps: 60 }), b.dark)
      c.shoe([0, 0.44, 0.05], 1.3, b.wear, b.trim)
    }, b.ground)
    const top = b.part([0, 1.95, 0], (c) => {
      const h = egg({ w: 0.98, h: 1.75, d: 0.84, y: 1.75, soft: 2.8, up: 2.5, jaw: (s) => 1 - 0.14 * s })
      c.add(h.solid(24, 18), b.skin)
      const many = b.one([2, 2, 1, 4])
      if (many === 4) for (const [x, y] of [[-0.36, 2.75], [0.36, 2.75], [-0.36, 2.1], [0.36, 2.1]]) c.eye([x, y, h.front(x, y) - 0.05], 0.52, 0.5, { lid: x * (y - 2.4) > 0 ? 0.35 : 0.05 })
      else for (const k of many === 1 ? [0] : [-1, 1]) c.eye([k * 0.36, 2.45, -0.86], many === 1 ? 1.1 : 0.6, 0.95, { pupil: [0.4, 0.4] })
      c.mouth([0, 1.55, -0.95], 0.72, 0.18, { thick: 0.08 })
      const shorts = [[0.0, 0.7, 0.6], [0.1, 0.94, 0.8], [0.72, 1.07, 0.92], [0.8, 1.0, 0.86]] as [number, number, number][]
      c.add(loft(shorts, { soft: 2.8, sides: 22 }), b.wear).ink(hem(shorts[2], { soft: 2.8, sides: 22 }))
      for (const [x, y] of [[-0.5, 0.42], [0.1, 0.32], [0.6, 0.5]]) c.add(plate(0.24, 0.24, [x, y, -0.92 + Math.abs(x) * 0.12], { soft: 2, deep: 0.12, sides: 10 }), b.trim)
      // ears for balance
      for (const k of [-1, 1]) c.add(worm([[k * 0.5, 3.1, 0], [k * 0.72, 3.9, 0.05], [k * 1.15, 4.0, 0.1]], [0.16, 0.22, 0.05], { sides: 8, flat: 0.6 }), b.dark)
    })
    const arms = [-1, 1].map((k) => b.part([k * 0.96, 3.3, 0], (c) => { c.arm([[0, 0, 0], [k * 0.46, -0.4, 0], [k * 0.56, -0.95, -0.12]], 0.13, b.skin, { side: k, size: 0.66 }) }))
    b.spots = { hat: { on: top, at: [0, 3.42, 0], wide: 0.6 }, hand: { on: arms[1], at: [0.56, -1.35, -0.2], wide: 0.2 } }
    return (m) => {
      const fast = m.going
      const { f, high, give: weight } = hop(m, 0.36)
      const give = weight * 0.5 + (1 - fast) * (0.05 + Math.sin(m.time * 3.1) * 0.05)
      coil.position.set(0, high * 1.3, -f)
      coil.rotation.x = Math.asin(Math.max(-0.5, Math.min(0.5, f / 1.95)))
      coil.scale.y = 1 - give * 0.7 + high * 0.18
      b.body.position.y = high * 1.3 + (coil.scale.y - 1) * 1.95
      top.rotation.set(-0.1 * fast, 0, Math.sin(m.time * 2.2) * 0.04)
      arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * (0.1 + high * 1.5 + m.say * Math.abs(Math.sin(m.time * 6)) * 0.6)))
    }
  },
}
