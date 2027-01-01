import { ball, block, type Corner, deep, egg, hem, loft, pale, paint, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, upon } from '@/scene/people/species/figure'

/** Rents out her throat. Furnished, no pets, and she hears everything that goes on in there. */
export const pouch: Species = {
  name: 'Gullamy', high: 5.6, wide: 1.4, skins: ['#dcb04c', '#d0a444', '#e0ba66', '#c89c50'],
  cloths: ['#6a3a5c', '#5a3454', '#744464'], things: ['mug', 'paper', 'bag', 'book'],
  make(b) {
    const fat = b.young ? 0.5 : b.some(0.88, 1.16)
    const f = figure(b, { hip: b.young ? 1.7 : 2.1, trunk: b.young ? 1.1 : 1.55, shoulders: 0.37, hips: b.some(0.5, 0.62), depth: 0.34, belly: b.some(0.1, 0.7), stoop: b.old ? 2.1 : b.young ? 0.8 : 1.5, neck: 0.42, thick: 0.92, arm: 1.04 })
    const inner = paint('#c86a5c')
    f.trunk((c) => {
      f.shirt(c, pale(b.wear, 0.45), { low: 0.2, off: 0.03 })
      f.gown(c, b.wear, { to: b.young ? 0.8 : 0.72, flare: 0.22, off: 0.055 })
      if (!b.young) {
        const y = f.at(0.06)
        c.add(worm(hem(f.over(y, 0.1), { soft: 2.6 }), [0.045, 0.045], { sides: 6, steps: 44 }), paint('#e8d8b0'))
        // the keys to everything, including to the lodger
        const z = f.over(y, 0.12)
        for (const [i, l] of [0.32, 0.42, 0.26].entries()) c.add(block(0.055, l, 0.05, [z[1] - 0.02 + i * 0.03, y - l / 2, -0.12 + i * 0.1], { sides: 6, bevel: 0.01 }), paint('#c8b070'))
      }
    })
    f.limbs({ sleeve: b.wear, trousers: null, feet: 'shoe', shoes: paint('#c86a5c') })
    if (!b.young) f.hold(0, [[-0.1, 0, -0.55], [1.2, 1.25, 0.55]])
    const h = egg({ w: 0.74, d: 0.78, h: 0.72, y: 0.78, soft: 2.6, up: 2.3, jaw: (s) => 1 + 0.12 * Math.max(0, -s) - 0.16 * Math.max(0, s) })
    const hair = b.old ? paint('#eeeae2') : b.one(['#8a4a2c', '#c05a30', '#4a3a40'].map(paint))
    f.head((c) => {
      c.add(h.solid(26, 13), b.skin)
      stare(c, h, { x: 0.235, y: 0.98, r: 0.22, brow: { color: hair, w: 0.4, thick: 0.08, up: 0.06, tilt: 0.1 }, lid: 0.25 })
      c.add(ball(0.2, 0.15, 0.18, upon(h, 0, 0.76, 0.05), 9), deep(b.skin, 0.88))
      // a mouth from here to there
      c.mouth([0, 0.5, 0], 1.0, 0.05, { thick: 0.05, open: 0.2, on: h })
      for (const k of [-1, 1]) crease(c, h, [[k * 0.34, 0.76], [k * 0.23, 0.72], [k * 0.12, 0.75]], [[k * 0.56, 0.62], [k * 0.63, 0.5], [k * 0.6, 0.38]])
      if (b.young) c.add(worm([[0, 1.4, 0.1], [0.02, 1.75, 0.15], [0.25, 1.85, 0.3]], [0.12, 0.12, 0.01], { sides: 7 }), hair)
      else {
        // set on Thursday, slept on since
        c.add(h.shell({ low: (a) => (Math.cos(a) > 0.5 ? 1.36 : 0.7), off: 0.08, sides: 28, rows: 5 }), hair)
        for (let i = 0; i < 9; i++) { const a = i * 0.698; const at = h.at(a, i % 2 ? 1.36 : 1.25, 0.08); c.add(worm([[at[0] * 0.95 - 0.2 * Math.cos(a), at[1], at[2] * 0.95 - 0.2 * Math.sin(a)], [at[0] * 0.95 + 0.2 * Math.cos(a), at[1], at[2] * 0.95 + 0.2 * Math.sin(a)]], [0.13, 0.13], { sides: 9 }), i % 3 ? paint('#d88aa0') : paint('#8ab0c0')) }
      }
      for (const k of [-1, 1]) c.add(ball(0.12, 0.16, 0.12, h.at(k * 1.5, 0.55, 0.06), 8), paint('#6ab0a8'))
    }, 0.74)
    // what hangs from the chin
    const at = f.nape
    const w = 0.62 * fat
    const bag = b.part([0, at[1] + 0.42, at[2] - 0.24], (c) => {
      const sack = egg({ w, h: 0.74 * fat, d: 0.56 * fat, y: -0.86 * fat, z: -0.2 * fat, soft: 2.2, up: 2.1, jaw: (s) => 1 - 0.28 * Math.max(0, s) })
      c.add(sack.solid(24, 13), pale(b.skin, 0.22))
      for (const k of [-1, 0, 1]) c.ink([0.55, 0.3, 0, -0.3].map((t): Corner => { const y = sack.y + sack.h * t; const x = k * 0.34 * fat; return [x, y, sack.front(x, y) - 0.014] }).slice(k ? 0 : 3))
      c.add(worm([sack.at(-0.55, -1.05 * fat, 0), sack.at(-0.45, -1.3 * fat, 0.01)], [0.03, 0.02], { sides: 5 }), paint('#c08aa0')).add(worm([sack.at(0.62, -1.0 * fat, 0), sack.at(0.44, -1.36 * fat, 0.01)], [0.03, 0.02], { sides: 5 }), paint('#c08aa0'))
      if (b.young) return
      // the way in
      const y = -0.52 * fat
      const mouth = Array.from({ length: 19 }, (_, i): Corner => { const a = (i / 18) * 6.283; const [x, q] = [Math.sin(a) * w * 0.62, y + Math.cos(a) * 0.2 * fat]; return [x, q, sack.front(x, q) - 0.01] })
      c.add(egg({ w: w * 0.62, h: 0.2 * fat, d: 0.03, y, z: sack.front(0, y) - 0.005 }).solid(16, 6), deep(inner, 0.55)).add(worm(mouth, [0.055, 0.055], { sides: 7, steps: 36 }), b.skin)
    })
    if (b.young) return (m) => { f.move(m, { stride: 0.6 }); bag.rotation.x = Math.sin(m.phase * 2) * 0.12 * m.going }
    // whoever lives in there at the moment
    const green = paint(b.one(['#8ab878', '#8fb4c8', '#d89a8a', '#b8a0d0']))
    const g = egg({ w: 0.27, h: 0.29, d: 0.25, y: 0.12, soft: 2.4, up: 2.3 })
    const lodger = b.part([0.03, -0.5 * fat, -0.56 * fat], (c) => {
      c.add(g.solid(16, 10), green)
      stare(c, g, { x: 0.098, y: 0.17, r: 0.1, pupil: 0.27 })
      c.mouth([0, -0.02, 0], 0.14, -0.1, { thick: 0.028, on: g })
      const cap = b.one([0, 1, 2])
      if (cap === 0) c.add(loft([[0.32, 0.25, 0.23], [0.36, 0.26, 0.24], [0.5, 0.17, 0.16], [0.6, 0.03, 0.03, 0.04, 0.12]], { soft: 2.2, sides: 14 }), WHITE).add(ball(0.1, 0.1, 0.1, [0.13, 0.6, 0.04], 7), paint('#c0503a'))
      else if (cap === 1) for (const k of [-1, 0, 1]) c.add(worm([[k * 0.05, 0.38, 0], [k * 0.12, 0.54, 0.02]], [0.03, 0.008], { sides: 5 }), paint('#3a2a30'))
      else c.add(g.shell({ low: (a) => (Math.cos(a) > 0.4 ? 0.32 : 0.08), off: 0.03, sides: 18, rows: 4 }), paint('#a8502c'))
    }, bag)
    return (m) => {
      const q = f.move(m, { stride: 0.4, sway: 0.07 })
      bag.rotation.set(Math.sin(m.phase * 2 - 0.8) * 0.07 * m.going + 0.02 * Math.sin(m.time * 1.7), 0, Math.sin(m.phase - 0.6) * 0.1 * m.going)
      // looks out when there is talk, and goes back in when there is trouble
      const out = Math.max(0, Math.min(1, 0.75 + Math.sin(m.time * 0.5) * 0.7 - q.mad))
      lodger.position.y = (-0.72 + 0.24 * out) * fat
      lodger.rotation.y = Math.sin(m.time * 0.9) * 0.4
    }
  },
}
