import { block, deep, egg, hem, loft, type Species, step, worm } from './kit'

/** Two opinions and one sweater. They take turns being right. */
export const twins: Species = {
  name: 'Geminid', high: 6.4, wide: 1.7, skins: ['#ff9a7a', '#8ad0a8', '#f0c860', '#a8a8f0'],
  make(b) {
    const other = b.skin.clone().offsetHSL(b.one([0.12, -0.1, 0.3]), 0, 0)
    b.part([0, 0, 0], (c) => {
      const knit = [[1.35, 1.12, 0.78], [1.42, 1.3, 0.92], [1.72, 1.32, 0.94], [1.78, 1.22, 0.86], [2.9, 1.22, 0.84], [3.5, 1.02, 0.66], [3.72, 0.74, 0.5]] as [number, number, number][]
      c.add(loft(knit, { sides: 26 }), b.wear).ink(hem(knit[1], { sides: 26 }), hem(knit[2], { sides: 26 }))
      for (const y of [2.1, 2.62]) c.add(loft([[y, 1.245, 0.875], [y + 0.24, 1.245, 0.87]], { sides: 26 }), b.trim)
      for (const k of [-1, 1]) c.arm([[k * 1.02, 3.3, 0], [k * 1.5, 2.8, 0.05], [k * 1.56, 2.2, -0.1], [k * 1.42, 1.85, -0.35]], 0.25, b.wear, { side: k, size: 0.9, hand: k < 0 ? b.skin : other })
    })
    const heads = [-1, 1].map((k) => b.part([k * 0.5, 3.55, 0], (c) => {
      const [wide, skin, up] = k < 0 ? [true, b.skin, 0.5] as const : [false, other, 0.95] as const
      c.add(worm([[0, -0.2, 0], [k * 0.22, up * 0.6, 0], [k * 0.4, up + 0.3, 0]], [0.3, 0.26, 0.28], { sides: 12 }), skin)
      c.add(loft([[0.06, 0.38, 0.38, 0, k * 0.04], [0.12, 0.44, 0.44, 0, k * 0.05], [0.34, 0.42, 0.42, 0, k * 0.1], [0.4, 0.34, 0.34, 0, k * 0.12]], { soft: 2.1 }), deep(b.wear, 0.82))
      c.put({ x: k * 0.42, y: up + 0.95 }, () => {
        c.add((wide ? egg({ w: 0.92, h: 0.62, d: 0.68, soft: 3, up: 2.6 }) : egg({ w: 0.62, h: 0.95, d: 0.6, soft: 2.8, up: 2.6 })).solid(22, 14), skin)
        const [x, y, z] = wide ? [0.4, 0.12, -0.72] : [0.27, 0.3, -0.64]
        for (const j of [-1, 1]) c.eye([j * x, y, z], wide ? 0.56 : 0.44, wide ? 0.52 : 0.66, { lid: wide ? 0.44 : 0, skin }).brow([j * x, y + (wide ? 0.4 : 0.52), z + 0.02], 0.5, wide ? j * 0.08 : -j * 0.1, deep(skin, 0.5), 0.1)
        c.mouth([0, y - (wide ? 0.4 : 0.62), z + 0.03], wide ? 0.6 : 0.36, wide ? -0.14 : 0.2)
        c.add(wide ? [...block(0.3, 0.5, 0.3, [-0.98, 0.05, 0]), ...block(0.3, 0.5, 0.3, [0.98, 0.05, 0])] : worm([[0, 0.8, 0], [0.1, 1.3, 0], [0.4, 1.35, 0]], [0.13, 0.1, 0.18], { sides: 8 }), deep(skin, 0.72))
      })
    }))
    const legs = [-0.52, 0.52].map((x, i) => b.part([x, 1.5, 0], (c) => { c.add(loft([[-1.1, 0.28, 0.3], [0, 0.4, 0.42]], { sides: 14 }), b.trim); c.shoe([0, -1.08, 0], 1.1, i ? other : b.skin) }, b.ground))
    b.spots = { hat: { on: heads[0], at: [-0.42, 2.02, 0], wide: 0.62 }, hand: { on: b.body, at: [1.42, 1.35, -0.45], wide: 0.3 } }
    return (m) => {
      step(legs, m)
      b.body.position.y = m.ride
      b.body.rotation.z = -m.lean * 0.05
      // now and then they look at each other, and regret it
      const cross = Math.max(0, Math.min(1, Math.sin(m.time * 0.5) * 4 - 2.6))
      heads.forEach((h, i) => h.rotation.set(0, (i ? 1 : -1) * cross * 0.7 + Math.sin(m.time * 0.7 + i * 2) * 0.14 * (1 - cross), Math.sin(m.time * 0.8 + i * 2.4) * 0.07 + m.say * Math.sin(m.time * 7 + i * 3) * 0.06))
    }
  },
}
