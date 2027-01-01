import { ball, hem, loft, type Species, step, WHITE } from './kit'

/** Knee-high, and there is never only one of them. The hat does not come off. */
export const mushroom: Species = {
  name: 'Capling', high: 1.9, wide: 0.9, skins: ['#e8dcc0', '#d8c0a0', '#c8d8c0'],
  make(b) {
    const cap = b.part([0, 0, 0], (c) => {
      c.add(loft([[0.2, 0.36, 0.34], [0.3, 0.46, 0.44], [0.9, 0.38, 0.36], [1.2, 0.34, 0.32]], { soft: 2.5, sides: 16 }), b.skin)
      for (const k of [-1, 1]) c.eye([k * 0.17, 0.82, -0.41], 0.25, 0.34, { lid: b.some(0, 0.4), pupil: [0.56, 0.6] })
      c.mouth([0, 0.5, -0.47], 0.24, b.one([0.14, -0.14]), { thick: 0.04 })
      const [w, h] = [b.some(0.8, 1.1), b.some(0.6, 0.95)]
      const hat = [[1.08, w * 0.7, w * 0.7], [1.1, w, w], [1.2, w * 1.04, w * 1.04], [1.2 + h * 0.45, w * 0.82, w * 0.82], [1.2 + h * 0.8, w * 0.5, w * 0.5], [1.2 + h, w * 0.16, w * 0.16]] as [number, number, number][]
      c.add(loft(hat, { soft: 2.1, sides: 20 }), b.wear).ink(hem(hat[1], { soft: 2.1, sides: 20 }))
      for (const [a, k, s] of [[0.4, 0.5, 0.26], [1.6, 0.4, 0.2], [2.7, 0.6, 0.3], [-0.8, 0.35, 0.18], [-2.0, 0.55, 0.26]]) c.add(ball(s, s * 0.6, s, [Math.sin(a) * w * (1 - k * 0.42), 1.2 + h * k * 0.9, -Math.cos(a) * w * (1 - k * 0.42)], 9), WHITE)
      for (const k of [-1, 1]) c.arm([[k * 0.38, 0.75, 0], [k * 0.68, 0.58, -0.02], [k * 0.72, 0.38, -0.14]], 0.07, b.skin, { size: 0.3, side: k })
    })
    const legs = [-0.18, 0.18].map((x) => b.part([x, 0.28, 0], (c) => { c.shoe([0, -0.12, 0], 0.46, b.trim) }, b.ground))
    b.spots.hand = { on: cap, at: [0.72, 0.2, -0.18], wide: 0.1 }
    return (m) => {
      step(legs, m)
      cap.position.y = m.rise * 0.06
      cap.rotation.z = -m.lean * 0.14 + Math.sin(m.time * 1.7) * 0.04
      cap.scale.y = 1 + m.say * Math.sin(m.time * 13) * 0.05
    }
  },
}
