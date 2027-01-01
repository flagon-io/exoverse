import { ball, deep, egg, hem, INK, loft, paint, type Species, worm } from './kit'

/** A robe with a lamp of its own. Of whoever is in there one sees a nose, two eyes, and on good days a hand. */
export const hood: Species = {
  name: 'Cowlin', high: 6.6, wide: 1.7, skins: ['#e8b088', '#c98b6a', '#8a5a40', '#f0c09a'],
  make(b) {
    const [nose, dark, glow, rope] = [b.some(0.35, 0.75), paint('#2b1f36'), paint('#ffd86a'), paint('#e2c39b')]
    const robe = b.part([0, 0, 0], (c) => {
      const cloth = [[0.02, 1.62, 1.4], [0.12, 1.72, 1.5], [0.9, 1.3, 1.1], [2.0, 1.02, 0.84], [3.0, 1.1, 0.84], [3.7, 0.8, 0.66]] as [number, number, number][]
      c.add(loft(cloth, { soft: 2.5, sides: 28 }), b.wear).ink(hem(cloth[1], { soft: 2.5, sides: 28 }))
      for (const [x, z] of [[-0.5, 1], [0.35, 1], [0.95, 0.8], [-1.05, 0.78]]) c.ink([[x * 0.72, 1.7, -0.9 * z], [x * 0.9, 0.9, -1.14 * z], [x * 1.15, 0.16, -1.5 * z]])
      const belt = [[2.02, 1.06, 0.88], [2.1, 1.14, 0.94], [2.24, 1.14, 0.94], [2.3, 1.06, 0.88]] as [number, number, number][]
      c.add(loft(belt, { sides: 24 }), rope).ink(hem([2.17, 1.15, 0.95], { sides: 24 })).add(worm([[0.3, 2.15, -0.96], [0.4, 1.6, -1.06], [0.38, 1.0, -1.22]], [0.08, 0.07, 0.12], { sides: 7 }), rope)
      // sleeves that somebody else will grow into
      for (const k of [-1, 1]) c.add(worm([[k * 0.84, 3.4, 0], [k * 1.42, 2.8, -0.05], [k * 1.42, 2.1, -0.5], [k * 0.85, 1.9, -1.05]], [0.3, 0.38, 0.5, 0.56], { sides: 12 }), b.wear).hand([k * 0.72, 1.98, -1.22], 0.8, b.skin, k)
    })
    const head = b.part([0, 3.4, -0.05], (c) => {
      const h = egg({ w: 1.02, h: 1.02, d: 0.9, y: 1.02, soft: 2.8, up: 2.6 })
      c.add(egg({ w: 0.9, h: 0.94, d: 0.72, y: 1.0, soft: 2.8, up: 2.6 }).solid(22, 12), dark)
      const low = (a: number) => (Math.cos(a) > 0.66 ? 1.72 : Math.cos(a) > 0.36 ? 0.1 + 1.62 * ((Math.cos(a) - 0.36) / 0.3) ** 0.8 : 0.1)
      c.add(h.shell({ low, off: (a, t) => 0.1 + 0.22 * t * Math.max(0, Math.cos(a)), sides: 40, rows: 10 }), b.wear).ink(Array.from({ length: 41 }, (_, i) => { const a = -1.2 + (i / 40) * 2.4; return h.at(a, low(a), 0.12 + 0.22 * Math.max(0, Math.cos(a))) }))
      // the point of it comes over the top, with the lamp
      c.add(worm([[0, 1.5, 0.35], [0, 2.3, 0.35], [0, 3.05, -0.3], [0, 3.0, -1.3], [0, 2.62, -1.72]], [0.84, 0.62, 0.34, 0.17, 0.09], { sides: 12, steps: 9 }), b.wear)
      const cape = [[-0.22, 1.24, 1.0], [-0.12, 1.3, 1.06], [0.2, 1.1, 0.94], [0.46, 0.92, 0.78]] as [number, number, number][]
      c.add(loft(cape, { sides: 24 }), deep(b.wear, 0.74)).ink(hem(cape[1], { sides: 24 }))
      for (const k of [-1, 1]) c.eye([k * 0.36, 1.2, -0.8], 0.44, 0.52, { lid: b.some(0.14, 0.42), pupil: [0.42, 0.5], skin: deep(b.wear, 0.55) })
      c.add(worm([[0, 1.0, -0.6], [0, 0.92, -1.0], [0.02, 0.74, -1.1 - nose]], [0.16, 0.2, 0.2], { sides: 10 }), b.skin).add(ball(0.46, 0.42, 0.42, [0.02, 0.7, -1.14 - nose], 12), b.skin)
    })
    const lamp = b.part([0, 2.64, -1.72], (c) => {
      c.add(worm([[0, 0, 0], [0, -0.3, 0]], [0.03, 0.03], { sides: 5 }), INK).add(loft([[-0.52, 0.34, 0.34], [-0.3, 0.1, 0.1]], { soft: 4, sides: 12 }), INK).add(loft([[-0.98, 0.2, 0.2], [-0.52, 0.25, 0.25]], { soft: 4, sides: 12 }), glow).add(loft([[-1.08, 0.3, 0.3], [-0.97, 0.3, 0.3]], { soft: 4, sides: 12 }), INK)
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) c.add(worm([[x * 0.21, -1, z * 0.21], [x * 0.25, -0.5, z * 0.25]], [0.025, 0.025], { sides: 5 }), INK)
    }, head)
    b.spots.hand = { on: robe, at: [0.72, 1.45, -1.4], wide: 0.3 }
    return (m) => {
      // no feet have been seen, and nobody asks
      const sway = Math.sin(m.phase) * m.going
      robe.rotation.set(-m.going * 0.05, sway * 0.1, -m.lean * 0.05)
      robe.scale.y = 1 + Math.sin(m.time * 1.5) * 0.008
      b.body.position.y = m.rise * 0.05
      head.rotation.set(m.say * Math.sin(m.time * 7) * 0.05 - m.going * 0.06, Math.sin(m.time * 0.55) * 0.22, Math.sin(m.time * 0.8) * 0.05 + sway * 0.05)
      lamp.rotation.set(Math.sin(m.time * 1.7) * 0.1 + m.going * 0.2 + Math.cos(m.phase * 2) * 0.12 * m.going, 0, -head.rotation.z + Math.sin(m.time * 1.3) * 0.08)
    }
  },
}
