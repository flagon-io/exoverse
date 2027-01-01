import { ball, type Corner, deep, egg, hem, loft, paint, type Species, worm } from '@/scene/people/species/kit'
import { crease, figure, teeth, upon } from '@/scene/people/species/figure'

/** One eye, and it is a good one. Eight feet of jumper under it, since they buy by the yard. */
export const mono: Species = {
  name: 'Ommet', high: 7.8, wide: 1.6, skins: ['#8cb4d8', '#9cc0dc', '#80a4cc', '#a4b8dc'],
  cloths: ['#2f6448', '#38704e', '#2a5a4c'], things: ['mug', 'watch', 'lamp', 'bag'],
  make(b) {
    const f = figure(b, { hip: b.young ? 1.15 : 1.7, trunk: b.young ? 1.6 : 3.35, shoulders: b.some(0.36, 0.46), hips: b.some(0.6, 0.78), depth: 0.42, belly: b.some(0.2, 1), stoop: b.old ? 1.8 : b.some(0.4, 0.9), neck: 0.36, arm: 0.84, thick: 1.12, hand: 1.2, stance: 0.8 })
    const stripe = b.one(['#efe2c0', '#d8b050', '#d0705a'].map(paint))
    f.trunk((c) => {
      const n = b.young ? 6 : 10
      for (let i = 0; i < n; i++) { const [p, q] = [-0.1 + (i / n) * 1.13, -0.1 + ((i + 1) / n) * 1.13]; const mid = (p + q) / 2; c.add(loft([f.over(f.at(p), 0.03), f.over(f.at(p + 0.006), 0.055), f.over(f.at(mid), 0.065), f.over(f.at(q - 0.006), 0.055), f.over(f.at(q), 0.03)], { soft: 2.6, sides: 20 }), i % 2 ? stripe : b.wear) }
      f.wide([f.over(f.at(-0.1), 0.07), f.over(f.at(0.2), 0.07), f.over(f.at(0.6), 0.07), f.over(f.at(1), 0.07)])
      f.collar(c, b.wear, { t: 1.02, off: 0.05, high: 0.5 })
      c.ink(hem(f.over(f.at(-0.095), 0.06), { soft: 2.6 }))
      // it was somebody's birthday
      if (b.roll() < 0.5) { const y = f.at(0.62); const z = f.front(y, 0.07); c.add(ball(0.5, 0.42, 0.08, [0, y, z], 14), stripe).add(ball(0.24, 0.24, 0.08, [0, y, z - 0.025], 12), b.wear) }
    })
    f.limbs({ sleeve: b.wear, cuff: stripe, trousers: paint('#6a5a4c'), feet: 'shoe', shoes: paint('#a04a34') })
    const h = egg({ w: 0.76, d: 0.72, h: 0.94, y: 0.94, soft: 2.5, up: 2.3, jaw: (s) => 0.98 - 0.12 * Math.max(0, -s) - 0.1 * Math.max(0, s) })
    const hair = b.old ? paint('#f0ece2') : b.one(['#e0a838', '#3a3040', '#b8502c'].map(paint))
    const cut = b.kind === 'mother' ? 'bun' : b.old ? 'ring' : b.one(['bowl', 'flat', 'curl'])
    f.head((c) => {
      c.add(h.solid(26, 15), b.skin)
      const [y, r] = [1.16, b.young ? 0.46 : 0.42]
      c.eye([0, y, h.front(0, y) + 0.06], r * 2, r * 1.94, { ball: r * 0.62, on: h, pupil: [0.2, 0.22], lid: 0.24, skin: deep(b.skin, 0.9) })
      // one brow has to do the work of two
      c.brow([0, y + r + 0.1, 0], 0.82, b.one([0.08, -0.08, 0]), hair, 0.13, h)
      crease(c, h, [[-0.36, 0.72], [-0.16, 0.64], [0.05, 0.62], [0.24, 0.66]])
      c.add(worm([upon(h, 0, 0.74, -0.03), upon(h, 0.02, 0.58, 0.1), upon(h, 0.02, 0.5, 0.05)], [0.07, 0.12, 0.1], { sides: 8, steps: 5 }), deep(b.skin, 0.88))
      c.mouth([0, 0.31, 0], 0.54, 0.12, { thick: 0.05, open: 0.4, on: h })
      if (!b.young) teeth(c, h, [[0.02, 0.33, 0.14, -0.1]])
      for (const k of [-1, 1]) c.add(egg({ w: 0.1, h: 0.2, d: 0.14, y: 0.88, z: 0.08 }).solid(9, 7).map((g) => g.translate(k * 0.76, 0, 0)), b.skin)
      if (cut === 'bowl') c.add(h.shell({ low: (a) => (Math.cos(a) > -0.1 ? 1.72 - 0.5 * Math.max(0, 0.45 - Math.cos(a)) : 0.7), off: 0.08, sides: 30, rows: 6 }), hair)
      else if (cut === 'flat') c.add(h.shell({ low: (a) => (Math.cos(a) > 0.2 ? 1.72 : 1.1), off: 0.05, sides: 28, rows: 5 }), hair).add(loft([[1.68, 0.54, 0.5], [2.12, 0.62, 0.56], [2.18, 0.58, 0.52]], { soft: 3, sides: 18 }), hair)
      else if (cut === 'curl') { for (let i = 0; i < 12; i++) { const a = i * 0.524; const lower = Math.cos(a) < 0.1; const [x, yy, z] = h.at(a, i % 2 ? 1.72 : lower ? 1.45 : 1.76, 0.02); c.add(ball(0.42, 0.38, 0.42, [x, yy, z], 9), i % 3 ? hair : deep(hair, 0.86)) } c.add(ball(0.9, 0.5, 0.8, [0, 1.84, 0.06], 12), hair) }
      else if (cut === 'bun') c.add(h.shell({ low: (a) => (Math.cos(a) > 0.2 ? 1.7 : 0.8), off: 0.06, sides: 28, rows: 6 }), hair).add(ball(0.62, 0.56, 0.62, [0, 2.1, 0.18], 12), hair)
      else c.add(h.shell({ low: (a) => 0.7 - 0.1 * Math.cos(a), high: () => 1.2, off: (a) => (Math.cos(a) > 0 ? 0 : 0.12), sides: 26, rows: 3 }), hair)
      if (b.old || b.roll() < 0.25) { const z = h.front(0, y) - 0.22; c.ink(Array.from({ length: 29 }, (_, i): Corner => [Math.sin(i * 0.2244) * 0.48, y + Math.cos(i * 0.2244) * 0.46, z + 0.06])); c.add(worm([[0.46, y - 0.1, z + 0.08], [0.72, 0.5, -0.4], [0.5, -0.1, -0.6]], [0.018, 0.018], { sides: 5, steps: 8 }), paint('#d8b04a')) }
    }, b.young ? 0.82 : 0.74)
    return (m) => { f.move(m, { stride: 0.6, sway: 0.08 }) }
  },
}
