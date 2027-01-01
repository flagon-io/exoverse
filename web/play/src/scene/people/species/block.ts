import { ball, block as box, egg, hem, loft, slab, type Species, step, WHITE } from './kit'

/** Shoulders, a jaw, and trousers up to the chin. Would not hurt a fly, and it asked one once. */
export const block: Species = {
  name: 'Slabbard', high: 4.3, wide: 1.9, skins: ['#d98bff', '#7ac8ff', '#ffd05c', '#ff7a9a'],
  make(b) {
    const broad = b.some(0.92, 1.1)
    b.part([0, 0, 0], (c) => {
      const all = [[1.05, 0.95, 0.72], [1.25, 1.12, 0.86], [2.2, 1.26, 0.98], [3.1, 1.36, 1.0], [3.62, 1.2, 0.84], [3.9, 0.86, 0.6], [3.98, 0.5, 0.35]].map(([y, w, d]) => [y, w * broad, d]) as [number, number, number][]
      c.add(loft(all, { soft: 3.4, sides: 26 }), b.skin)
      const slacks = [[0.9, 0.92, 0.72], [1.0, 1.06, 0.84], [1.25, 1.17, 0.91], [1.86, 1.27, 0.99], [1.94, 1.24, 0.96]].map(([y, w, d]) => [y, w * broad, d]) as [number, number, number][]
      c.add(loft(slacks, { soft: 3.4, sides: 26 }), b.wear).ink(hem(slacks[3], { soft: 3.4, sides: 26 }))
      for (const k of [-1, 1]) c.add(slab([[0.62, 1.8], [0.86, 1.8], [1.0, 3.2], [0.78, 3.2]].map(([x, y]): [number, number] => [x * k * broad, y]), -1.06, 0.12), b.trim).add(ball(0.17, 0.17, 0.08, [k * 0.74 * broad, 1.76, -1.08], 8), WHITE)
      // small eyes, close together, and everything else is chin
      for (const k of [-1, 1]) c.eye([k * 0.25, 3.28, -0.96], 0.4, 0.44, { lid: 0.18, pupil: [0.5, 0.6] })
      c.brow([0, 3.66, -0.92], 1.05, 0, b.dark, 0.17)
      c.add(egg({ w: 0.98 * broad, h: 0.42, d: 0.3, y: 2.42, z: -0.92, soft: 3 }).solid(20, 10), b.skin)
      c.mouth([0, 2.72, -1.17], 1.3, b.one([-0.03, 0.03]), { thick: 0.08, open: 0.24 })
      for (const k of [-1, 1]) c.add(slab([[0.36, 2.68], [0.6, 2.68], [0.52, 3.02], [0.44, 3.02]].map(([x, y]): [number, number] => [x * k, y]), -1.23, 0.1), WHITE)
      c.add(ball(0.3, 0.44, 0.24, [-1.36 * broad, 3.1, 0], 10), b.dark).add(ball(0.3, 0.44, 0.24, [1.36 * broad, 3.1, 0], 10), b.dark)
    })
    const arms = [-1, 1].map((k) => b.part([k * 1.46 * broad, 2.6, -0.1], (c) => {
      c.add(loft([[-1.42, 0.38, 0.42], [-0.7, 0.4, 0.44], [0, 0.32, 0.34], [0.3, 0.16, 0.18]], { soft: 2.8, sides: 16 }).map((g) => g.rotateZ(k * 0.27)), b.skin)
      c.hand([k * 0.44, -1.2, 0], 1.35, b.skin, k)
      c.add(box(0.94, 0.22, 0.98, [k * 0.36, -1.1, 0], { sides: 14 }), b.wear)
    }))
    const legs = [-0.52, 0.52].map((x) => b.part([x * broad, 1.1, 0], (c) => { c.add(loft([[-0.72, 0.4, 0.42], [0, 0.44, 0.46]], { sides: 16 }), b.wear); c.shoe([0, -0.68, 0], 1.16, b.trim) }, b.ground))
    b.spots = { hat: { on: b.body, at: [0, 3.92, 0], wide: 0.62 }, hand: { on: arms[1], at: [0.44, -1.95, -0.1], wide: 0.4 } }
    return (m) => {
      step(legs, m)
      arms.forEach((a, i) => (a.rotation.x = -Math.sin(m.phase + i * Math.PI) * 0.5 * m.going + m.say * Math.sin(m.time * 5 + i * 2) * 0.15))
      b.body.position.y = m.ride + Math.sin(m.time * 1.6) * 0.015
      b.body.rotation.z = -m.lean * 0.09
    }
  },
}
