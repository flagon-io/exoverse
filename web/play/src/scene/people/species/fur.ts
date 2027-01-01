import { ball, egg, INK, loft, paint, type Species, stroke, WHITE, worm, step } from './kit'

/** Hair, mostly. It is not known what the rest is. The glasses help it, or so it says. */
export const fur: Species = {
  name: 'Moppet', high: 5.2, wide: 1.7, skins: ['#c88a5a', '#f2e4c8', '#7a8ac8', '#e87a5a'],
  make(b) {
    const long = b.some(0.85, 1.15)
    b.part([0, 0, 0], (c) => {
      c.add(egg({ w: 1.2, h: 1.9, d: 1.05, y: 2.75, soft: 2.3, up: 2.4 }).solid(20, 14), b.dark)
      // locks like shingles, from the bottom up
      for (let j = 0; j < 5; j++) {
        const [y, r, n] = [1.6 + j * 0.68, [1.22, 1.3, 1.24, 1.04, 0.66][j], [13, 13, 12, 10, 7][j]]
        for (let i = 0; i < n; i++) {
          const a = ((i + (j % 2) / 2) / n) * Math.PI * 2 + b.some(-0.07, 0.07)
          const [x, z, l] = [Math.sin(a), -Math.cos(a) * 0.9, b.some(0.85, 1.15) * long]
          c.add(worm([[x * r * 0.72, y + 0.5, z * r * 0.72], [x * r * 1.06, y + 0.15, z * r * 1.06], [x * r * 1.12, y - 0.5 * l, z * r * 1.12], [x * r * 1.2, y - 0.95 * l, z * r * 1.2]], [0.2, 0.36, 0.27, 0.03], { sides: 6, steps: 5 }), (i + j) % 3 ? b.skin : (i + j) % 2 ? b.light : b.dark)
        }
      }
      for (const [x, z, t] of [[0, 0, 0.1], [-0.3, 0.1, -0.5], [0.3, 0.1, 0.55]]) c.add(worm([[x, 4.4, z], [x + t * 0.4, 4.95, z], [x + t * 1.3, 5.15, z - 0.1]], [0.26, 0.2, 0.02], { sides: 6 }), b.skin)
      c.add(ball(0.52, 0.46, 0.5, [0, 2.95, -1.55], 12), INK).add(ball(0.13, 0.1, 0.06, [0.1, 3.06, -1.79], 7), WHITE)
      const sight = b.one(['two', 'two', 'three', 'one'])
      if (b.roll() > 0.5) for (const k of [-1, 1]) c.add(worm([[k * 0.6, 4.2, 0], [k * 1.1, 4.7, -0.05], [k * 1.05, 5.3, -0.2]], [0.24, 0.18, 0.03], { sides: 8 }), paint('#f2e6cf'))
      // the hair parts for the eyes, and they sit in it
      for (const [x, y, w] of sight === 'one' ? [[0, 3.62, 1.12]] : sight === 'three' ? [[-0.62, 3.4, 0.74], [0.62, 3.4, 0.74], [0, 3.8, 0.74]] : [[-0.5, 3.45, 0.82], [0.5, 3.45, 0.82]]) c.add(ball(w, w, 1.1, [x, y, -0.98], 14), b.dark)
      if (sight === 'three') for (const [x, y] of [[-0.62, 3.4], [0.62, 3.4], [0, 3.8]]) c.eye([x, y, -1.5], 0.6, 0.62, { soft: 2, lid: x ? 0.14 : 0.3 })
      else if (sight === 'one') c.eye([0, 3.62, -1.5], 1.0, 0.94, { soft: 2.2, lid: 0.24 })
      else for (const k of [-1, 1]) c.eye([k * 0.5, 3.45, -1.52], 0.66, 0.66, { soft: 2, pupil: [0.26, 0.26] }).add(stroke(Array.from({ length: 13 }, (_, i): [number, number] => [k * 0.5 + Math.sin((i / 12) * 6.283) * 0.4, 3.45 + Math.cos((i / 12) * 6.283) * 0.4]), 0.09, -1.6, 0.1), b.wear)
      if (sight === 'two') c.add(stroke([[-0.16, 3.5], [0, 3.56], [0.16, 3.5]], 0.09, -1.6, 0.1), b.wear)
      if (sight === 'two') for (const k of [-1, 1]) c.add(worm([[k * 0.9, 3.5, -1.55], [k * 1.12, 3.54, -1.2], [k * 1.16, 3.5, -0.6]], [0.045, 0.045], { sides: 5 }), b.wear)
    })
    const legs = [-0.5, 0.5].map((x) => b.part([x, 0.9, -0.1], (c) => { c.add(loft([[-0.5, 0.15, 0.15], [0.3, 0.2, 0.2]], { soft: 2, sides: 10 }), b.dark); c.shoe([0, -0.42, -0.05], 1.3, b.wear, b.trim) }, b.ground))
    return (m) => {
      step(legs, m)
      const w = Math.sin(m.time * 1.8) * 0.012 + m.say * Math.sin(m.time * 12) * 0.03
      b.body.scale.set(1 - w, 1 + w, 1 - w)
      b.body.rotation.set(0, Math.sin(m.phase) * 0.12 * m.going, -m.lean * 0.1)
      b.body.position.y = m.ride
    }
  },
}
