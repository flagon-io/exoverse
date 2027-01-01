import { type Corner, deep, egg, pale, paint, type Species, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, teeth, upon } from '@/scene/people/species/figure'

/** The face is in the right place and the wrong way up. The beard is worn on top, and keeps the rain out of the mouth. */
export const flip: Species = {
  name: 'Antipod', high: 6, wide: 1.4, skins: ['#a894cc', '#9c8cc8', '#b49ccc', '#a08cbc'],
  cloths: ['#e8c83c', '#e0bc34', '#ecd050'], things: ['umbrella', 'umbrella', 'mug', 'lamp'],
  make(b) {
    const her = b.kind === 'aunt'
    const f = figure(b, { hip: b.young ? 1.65 : 2.15, trunk: b.young ? 1.15 : 1.6, shoulders: b.some(0.4, 0.5), hips: b.some(0.44, 0.56), depth: 0.31, belly: b.some(0.2, 1.3), stoop: b.old ? 1.3 : 0.3, neck: 0.4, thick: 1.05 })
    const hair = b.old ? paint('#f0ece4') : b.one(['#3a2f4a', '#b8502c', '#7a4a34'].map(paint))
    f.trunk((c) => {
      // oilskin, as the weather gets in from below
      f.gown(c, b.wear, { to: b.young ? 0.75 : 0.95, flare: 0.3, off: 0.06 })
      f.collar(c, deep(b.wear, 0.88), { off: 0.07, high: 0.2 })
      c.ink([-0.55, -0.2, 0.1, 0.4, 0.7, 1, 1.12].map((t): Corner => [0.02, f.at(t), t < 0.05 ? f.front(f.at(0.05), 0.08) + (0.05 - t) * -0.12 : f.front(f.at(t), 0.08)]))
      for (const t of [0.08, 0.38, 0.68, 0.96]) c.add(worm([[-0.12, f.at(t), f.front(f.at(t), 0.08)], [0.16, f.at(t) + 0.02, f.front(f.at(t), 0.08)]], [0.035, 0.035], { sides: 6, steps: 3 }), paint('#5a4030'))
    })
    f.limbs({ sleeve: b.wear, trousers: paint('#5a6078'), feet: 'boot', shoes: paint('#3f8a78') })
    const h = egg({ w: 0.63, d: 0.62, h: 1.0, y: 1.0, soft: 2.7, up: 2.4, jaw: (s) => 0.94 - 0.16 * Math.max(0, -s) + 0.04 * s })
    f.head((c) => c.put({ y: 1.92, turn: [0, 0, Math.PI] }, () => {
      // drawn like anybody's, and then turned over
      c.add(h.solid(24, 14), b.skin)
      stare(c, h, { y: 1.13, r: 0.255, x: 0.25, brow: { color: hair, w: 0.44, thick: 0.1, up: 0.05, tilt: b.one([0.12, -0.12]) } })
      c.add(worm([upon(h, 0, 1.06, -0.03), upon(h, 0.02, 0.84, 0.13), upon(h, 0.03, 0.7, 0.09)], [0.07, 0.11, 0.12], { sides: 8, steps: 6 }), deep(b.skin, 0.88))
      c.mouth([0, 0.4, 0], 0.58, 0.1, { thick: 0.055, open: 0.42, on: h })
      teeth(c, h, [[0.12, 0.42, 0.09, -0.1]])
      for (const k of [-1, 1]) { crease(c, h, [[k * 0.42, 0.88], [k * 0.27, 0.81], [k * 0.14, 0.86]]); c.add(egg({ w: 0.09, h: 0.2, d: 0.14, y: 1.02, z: 0.05 }).solid(9, 7).map((g) => g.translate(k * 0.64, 0, 0)), b.skin) }
      const style = b.young ? 'none' : her ? 'tuft' : b.one(['full', 'goat', 'fork'])
      if (style === 'full') { c.add(h.shell({ low: () => 0.02, high: (a) => (Math.cos(a) > 0.25 ? 0.24 : 0.75), off: 0.1, sides: 28, rows: 4 }), hair); for (let i = 0; i < 9; i++) { const t = (i - 4) / 4; c.add(worm([[t * 0.46, 0.22 + t * t * 0.2, -0.3 + t * t * 0.2], [t * 0.5, -0.12, -0.3], [t * 0.34 + 0.05 * Math.sin(i * 3), -0.62 + Math.abs(t) * 0.32, -0.12]], [0.13, 0.15, 0.015], { sides: 7, steps: 7 }), i % 2 ? deep(hair, 0.88) : hair) } }
      if (style === 'goat') c.add(worm([[0, 0.14, -0.42], [0.04, -0.3, -0.36], [-0.04, -0.85, -0.05]], [0.22, 0.2, 0.015], { sides: 9, steps: 9 }), hair)
      if (style === 'fork') for (const k of [-1, 1]) c.add(worm([[k * 0.1, 0.14, -0.4], [k * 0.26, -0.28, -0.36], [k * 0.52, -0.6, -0.2], [k * 0.66, -0.5, -0.12]], [0.17, 0.17, 0.09, 0.015], { sides: 8, steps: 9 }), hair)
      if (style === 'tuft') { c.add(h.shell({ low: () => 0.02, high: () => 0.2, off: 0.07, sides: 26, rows: 3 }), pale(b.skin, 0.2)); for (const [x, t] of [[-0.12, -0.2], [0, 0.05], [0.12, 0.3]]) c.add(worm([[x, 0.05, -0.1], [x + t * 0.5, -0.24, -0.1], [x + t, -0.32, -0.16]], [0.05, 0.045, 0.01], { sides: 6 }), hair) }
      // and the hair hangs down, since it doesn't know any better
      c.add(h.shell({ low: (a) => (Math.cos(a) > 0.45 ? 1.62 : 0.95), off: 0.06, sides: 28, rows: 6 }), hair)
      for (let i = 0; i < (her ? 13 : 9); i++) { const a = 0.75 + (i / (her ? 12 : 8)) * 4.78; const [x, , z] = h.at(a, 1.5, 0.03); const l = her ? 0.85 : 0.3; c.add(worm([[x * 0.98, 1.55, z], [x * 1.12, 1.9, z * 1.1], [x * 1.05, 1.95 + l * (0.8 + 0.2 * Math.sin(i * 2)), z * 1.1]], [0.14, 0.17, 0.02], { sides: 7, steps: 7, flat: 0.7 }), i % 2 ? deep(hair, 0.88) : hair) }
    }), b.young ? 0.72 : 0.66)
    return (m) => { f.move(m, { stride: 0.55, sway: 0.05 }) }
  },
}
