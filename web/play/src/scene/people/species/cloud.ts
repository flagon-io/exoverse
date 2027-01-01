import { ball, block, loft, pale, paint, type Species, worm } from './kit'

/** Weather, off duty. It has a briefcase, and it drips on it. */
export const cloud: Species = {
  name: 'Nimbon', high: 6.2, wide: 2, skins: ['#dfe6f2', '#9aa8c8', '#f2d8e4', '#b8c8c0'],
  make(b) {
    const puffs = b.part([0, 4, 0], (c) => {
      const n = 7 + Math.floor(b.roll() * 3)
      c.add(ball(3.0, 1.9, 1.8, [0, 0, 0], 16), b.skin)
      for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * Math.PI; const r = b.some(1.0, 1.5); c.add(ball(r, r, r, [Math.cos(a) * 1.35, 0.1 + Math.sin(a) * 0.85, b.some(-0.15, 0.35)], 12), i % 3 ? b.skin : pale(b.skin, 0.5)) }
      for (const [x, z] of [[-1.1, -0.35], [-0.35, -0.5], [0.5, -0.45], [1.15, -0.3]]) c.add(ball(1.1, 0.9, 0.9, [x, -0.62, z + 0.35], 12), b.dark)
      for (const k of [-1, 1]) c.eye([k * 0.5, 0.18, -1.08], 0.66, 0.74, { lid: 0.3, tilt: -k * 0.12 }).brow([k * 0.54, 0.78, -1.06], 0.72, -k * 0.1, b.dark, 0.16)
      c.mouth([0, -0.42, -1.02], 0.66, -0.14)
    })
    const tie = b.part([0, 3.15, -0.62], (c) => { c.add(block(0.34, 0.3, 0.2), b.wear).add(loft([[-1.3, 0.02, 0.05], [-1.05, 0.3, 0.07], [0, 0.13, 0.08]], { soft: 4, sides: 12 }), b.wear).ink([[-0.24, -0.72, -0.09], [0.2, -0.5, -0.09]]) })
    const arm = b.part([1.5, 3.55, -0.1], (c) => {
      const [hide, strap] = [paint('#8a5a3c'), paint('#5e3727')]
      c.add(worm([[0, 0, 0], [0.4, -0.5, -0.1], [0.36, -1.2, -0.2]], [0.3, 0.24, 0.26], { sides: 9 }), b.dark)
      c.add(block(0.46, 1.0, 1.4, [0.36, -2.0, -0.2], { bevel: 0.1, soft: 6 }), hide).add(block(0.5, 0.14, 1.44, [0.36, -1.8, -0.2], { bevel: 0.04, soft: 6 }), strap).add(worm([[0.36, -1.5, -0.5], [0.36, -1.3, -0.4], [0.36, -1.3, 0], [0.36, -1.5, 0.1]], [0.05, 0.05], { sides: 6 }), strap)
    })
    const drops = [0, 1, 2, 3, 4].map((i) => b.part([-1 + i * 0.5, 2.6, 0.1], (c) => { c.add(worm([[0, 0.24, 0], [0, 0, 0], [0, -0.14, 0]], [0.01, 0.09, 0.08], { sides: 6 }), paint('#5fb4e8')) }))
    b.spots.hat = { on: puffs, at: [0.1, 1.42, 0.1], wide: 0.62 }
    return (m) => {
      b.body.position.y = Math.sin(m.time * 1.1) * 0.16
      b.body.rotation.x = -m.going * 0.12
      puffs.scale.set(1 + Math.sin(m.time * 1.4) * 0.02, 1 + Math.sin(m.time * 1.4 + 2) * 0.025 + m.say * Math.sin(m.time * 12) * 0.02, 1)
      tie.rotation.x = m.going * 0.4 + Math.sin(m.time * 1.6) * 0.06
      arm.rotation.x = Math.sin(m.time * 1.2) * 0.06 + m.going * 0.2
      drops.forEach((d, i) => { const k = (m.time * 0.8 + i * 0.37) % 1; d.position.y = 2.9 - k * k * 2.7; d.visible = k < 0.95 })
    }
  },
}
