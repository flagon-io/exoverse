import { ball, type Corner, deep, egg, loft, type Lump, paint, type Species, step, WHITE, worm } from './kit'

/** Opens for friends, and for the post. Holds the door with both hands, in case. */
export const clam: Species = {
  name: 'Clamantine', high: 3.6, wide: 2, skins: ['#d8a8c8', '#a8c0e0', '#e8c8a0', '#a0d0b8'],
  make(b) {
    const flesh = paint(b.one(['#ff8a9a', '#ffb07a', '#b88ad8', '#7ac8b8']))
    const [ribs, deepness, band] = [b.one([10, 14, 20]), b.some(0.82, 1.15), b.one([0, 0.25, 0.5])]
    const half = (c: Lump, up: number) => {
      const h = egg({ w: 1.85, h: 0.95 * deepness, d: 1.35, soft: 2.3, up: 2 })
      const wave = (a: number) => 0.12 + 0.05 * Math.sin(a * ribs)
      c.put({ size: [1, up, 1] }, () => {
        c.add(h.shell({ low: () => 0.02, off: (a, t) => wave(a) * t, sides: 64, rows: 9 }), b.skin)
        if (band) c.add(h.shell({ low: () => band, high: () => band + 0.14, off: (a) => wave(a) * (1 - band) + 0.03, sides: 64, rows: 1 }), b.light)
        for (let i = 0; i < 13; i++) { const a = -2.2 + (i / 12) * 4.4; c.ink(Array.from({ length: 7 }, (_, j) => h.at(a, 0.06 + j * 0.14, wave(a) * (1 - j * 0.14) + 0.02))) }
      })
    }
    /** The soft edge of somebody who would rather not. */
    const frill = (c: Lump, y: number, up: number) => { const h = egg({ w: 1.78, h: 0.5, d: 1.28, y, soft: 2.3, up: 2 }); c.add(worm(Array.from({ length: 41 }, (_, i): Corner => { const a = -2.3 + (i / 40) * 4.6; const [x, , z] = h.at(a, y, 0.1 + 0.07 * Math.sin(i * 1.9)); return [x, y + up * (0.05 + 0.07 * Math.sin(i * 1.3 + up)), z] }), [0.11, 0.13, 0.1, 0.13, 0.11], { sides: 7, steps: 80 }), flesh) }
    b.part([0, 1.35, 0], (c) => { half(c, -0.8); c.add(egg({ w: 1.7, h: 0.3, d: 1.2, soft: 2.3 }).solid(24, 8), deep(flesh, 0.86)); frill(c, 0.06, -1) })
    // all of it that anybody ever gets to see
    const inside = b.part([0, 1.6, -0.35], (c) => {
      const h = egg({ w: 0.92, h: 0.72, d: 0.66, y: 0.42, soft: 2.3, up: 2.2, jaw: (s) => 1 - 0.16 * Math.max(0, s) })
      c.add(h.solid(24, 13), flesh)
      for (const k of [-1, 1]) { c.eye([k * 0.29, 0.62, h.front(k * 0.27, 0.62) + 0.04], 0.55 * (k < 0 ? 1.05 : 0.96), 0.54, { ball: 0.18, on: h, pupil: [0.25, 0.27], lid: 0.16, skin: deep(flesh, 0.88) }).brow([k * 0.3, 0.95, 0], 0.36, k * -0.14, deep(flesh, 0.5), 0.08, h); c.add(ball(0.24, 0.14, 0.05, [k * 0.55, 0.32, h.front(0.55, 0.32)], 8), deep(flesh, 0.85)) }
      c.mouth([0, 0.18, 0], 0.4, -0.06, { thick: 0.05, open: 0.4, on: h })
    })
    const pearl = b.part([1.0, 1.62, -0.55], (c) => c.add(ball(0.46, 0.46, 0.46, [0, 0, 0], 14), WHITE).add(ball(0.12, 0.08, 0.05, [-0.08, 0.1, -0.2], 7), paint('#ffd8e8')))
    const hands = [-1, 1].map((k) => b.part([k * 0.92, 1.72, -0.55], (c) => c.add(worm([[0, 0, 0], [k * 0.6, -0.06, -0.5], [k * 0.72, 0.3, -0.72]], [0.17, 0.14, 0.12], { sides: 9, steps: 9 }), flesh).hand([k * 0.72, 0.52, -0.72], 0.6, flesh, k)))
    const lid = b.part([0, 1.45, 1.1], (c) => c.put({ z: -1.1 }, () => { half(c, 1); c.add(egg({ w: 1.7, h: 0.12, d: 1.2, soft: 2.3 }).solid(24, 6), deep(flesh, 0.7)); frill(c, -0.02, 1) }))
    const legs = [-0.6, 0.6].map((x) => b.part([x, 0.85, 0.1], (c) => { c.add(loft([[-0.5, 0.17, 0.17], [0, 0.2, 0.2]], { soft: 2, sides: 10 }), b.dark); c.shoe([0, -0.48, 0], 1.0, b.wear, b.trim) }, b.ground))
    return (m) => {
      step(legs, m)
      const shy = Math.max(0, Math.min(1, Math.sin(m.time * 0.45) * 5 - 3.6)) * (1 - m.say)
      lid.rotation.x = (0.78 + m.say * Math.sin(m.time * 12) * 0.13 + Math.sin(m.time * 1.2) * 0.02) * (1 - shy * 0.55)
      inside.scale.y = 1 - shy * 0.35
      pearl.position.y = 1.62 - shy * 0.2
      hands.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(-0.1 + shy * 0.5 + m.say * Math.max(0, Math.sin(m.time * 4 + i * 2.4)) * 0.4, k * shy * 0.5, 0) })
      b.body.position.y = m.ride
      b.body.rotation.z = -m.lean * 0.08
    }
  },
}
