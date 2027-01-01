import { ball, block, type Corner, deep, egg, hem, INK, loft, paint, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { crease, figure, stare } from '@/scene/people/species/figure'

/** A mouth from top to bottom, so there are two sides to everything they say. They work for the railway. */
export const seam: Species = {
  name: 'Bivvit', high: 6, wide: 1.4, skins: ['#a8c890', '#98bc8c', '#b6c884', '#8cb898'],
  cloths: ['#2c3e66', '#26365c', '#344a74'], things: ['paper', 'lamp', 'watch', 'case'],
  make(b) {
    const chief = b.kind === 'chief'
    const f = figure(b, { hip: b.young ? 1.75 : 2.45, trunk: b.young ? 1.15 : 1.5, shoulders: chief ? 0.52 : b.some(0.4, 0.46), hips: chief ? 0.52 : b.some(0.38, 0.46), depth: 0.3, belly: chief ? 1.4 : b.some(0.1, 0.7), stoop: b.old ? 1.2 : 0.1, neck: 0.4 })
    const brass = paint('#d8ac44')
    f.trunk((c) => {
      f.gown(c, b.wear, { to: f.at(-0.24), flare: 0.1, off: 0.06 })
      f.collar(c, b.wear, { off: 0.06, high: 0.22 })
      for (const s of [-1, 1]) f.buttons(c, brass, [0.14, 0.38, 0.62, 0.84], { x: s * 0.15, off: 0.06, r: 0.045 })
      // the coat has one seam as well
      c.ink([-0.2, 0.05, 0.3, 0.6, 0.9, 1.1].map((t): Corner => [0, f.at(t), f.front(f.at(t), 0.075)]))
      if (!b.young) f.belt(c, paint('#4a3428'), 0.03, { off: 0.09, high: 0.13, buckle: brass })
      const from = f.over(f.top)
      for (const s of [-1, 1]) for (let i = 0; i < (chief ? 3 : 1); i++) c.add(block(0.1, 0.05, 0.34, [s * (from[1] - 0.06 - i * 0.12), f.top + 0.1 + i * 0.045, from[3]! + 0.12], { sides: 6 }), brass)
    })
    f.limbs({ sleeve: b.wear, cuff: chief ? brass : paint('#c0483a'), trousers: deep(b.wear, 0.84), shoes: INK, hand: WHITE })
    if (chief) { f.hold(0, [[-0.45, 0, -0.42], [0.85, 0.95, 0.6]]); f.hold(1, [[-0.45, 0, 0.42], [0.85, -0.95, -0.6]]); b.spots.hand = undefined }
    const broad = b.some(1.12, 1.32)
    const h = egg({ w: broad, d: 0.62, h: 0.84, y: 0.86, soft: 2.7, up: 2.3, jaw: (s) => 0.96 - 0.2 * Math.max(0, -s) })
    const hair = b.old ? paint('#eceadf') : b.one(['#5a3a2a', '#2a2a38', '#c07a3a'].map(paint))
    f.head((c) => {
      c.add(h.solid(28, 14), b.skin)
      const x = broad * 0.6
      stare(c, h, { x, y: 1.02, r: 0.235, brow: { color: hair, w: 0.36, thick: 0.1, up: 0.05, tilt: b.one([0.14, -0.1, 0]) } })
      for (const k of [-1, 1]) {
        crease(c, h, [[k * (x - 0.2), 0.74], [k * x, 0.7], [k * (x + 0.12), 0.75]])
        // each side has its own nostril and its own opinion
        crease(c, h, [[k * 0.27, 0.92], [k * 0.31, 0.85], [k * 0.27, 0.8]])
        // the lips, on the left and on the right
        c.add(worm([[0, 1.3, h.front(0, 1.3) - 0.0], [k * 0.12, 1.08, h.front(0.12, 1.08) - 0.035], [k * 0.145, 0.76, h.front(0.14, 0.76) - 0.045], [k * 0.12, 0.45, h.front(0.12, 0.45) - 0.035], [0, 0.23, h.front(0, 0.23)]], [0.035, 0.075, 0.085, 0.075, 0.035], { sides: 8, steps: 14 }), deep(b.skin, 0.84))
        for (let i = 0; i < 2; i++) crease(c, h, [[k * (0.26 + i * 0.09), 0.6 - i * 0.02], [k * (0.3 + i * 0.09), 0.48], [k * (0.26 + i * 0.09), 0.36]])
      }
      c.put({ y: 0.76, z: h.front(0, 0.76) - 0.045, turn: [0, 0, -Math.PI / 2] }, () => c.mouth([0, 0, 0], 0.88, 0, { thick: 0.05, open: 0.34, teeth: WHITE }))
      c.add(h.shell({ low: (a) => (Math.cos(a) > 0.35 ? 1.42 : 0.72), off: 0.05, sides: 30, rows: 6 }), hair)
      if (b.young) return void c.add(worm([[0, 1.62, 0], [0, 1.95, 0.06], [0.2, 2.02, 0.12]], [0.1, 0.1, 0.01], { sides: 7 }), hair)
      // a cap that was made for a narrower profession
      const top: [number, number, number, number][] = [[1.5, 0.6, 0.52, 0.04], [1.64, 0.64, 0.56, 0.05], [1.86, 0.94, 0.74, 0.07], [1.94, 0.91, 0.71, 0.09], [2.02, 0.56, 0.46, 0.12]]
      c.add(loft(top, { soft: 2.3, sides: 26 }), b.wear).add(loft([[1.48, 0.66, 0.58, 0.04], [1.62, 0.67, 0.59, 0.05]], { soft: 2.3, sides: 26 }), chief ? brass : paint('#c0483a')).ink(hem(top[2], { soft: 2.3, sides: 26 }))
      c.add(worm([[-0.5, 1.5, -0.3], [0, 1.53, -0.8], [0.5, 1.5, -0.3]], [0.06, 0.2, 0.06], { sides: 8, steps: 12, flat: 0.18 }), INK).add(ball(0.2, 0.2, 0.08, [0, 1.76, -0.68], 9), brass)
    }, b.young ? 0.72 : 0.68)
    return (m) => { f.move(m, { stride: 0.55, sway: 0.03 }) }
  },
}
