import { ball, type Corner, deep, egg, hem, INK, loft, pale, paint, slab, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { crease, figure, stare } from '@/scene/people/species/figure'

/** The face stops at the skull, and is delighted to meet you. Undertakers, all of them, and very good at weddings. */
export const bones: Species = {
  name: 'Mortlin', high: 6.4, wide: 1.9, skins: ['#efe4c8', '#e8dcc4', '#f2e8d4', '#e4d8b8'],
  cloths: ['#3a3444', '#403440', '#34383f'], things: ['umbrella', 'paper', 'watch', 'case'],
  make(b) {
    const f = figure(b, { hip: b.young ? 1.7 : 2.3, trunk: b.young ? 1.1 : 1.5, shoulders: b.some(0.4, 0.48), hips: b.some(0.4, 0.5), depth: 0.3, belly: b.some(0, 1.2), stoop: b.old ? 1.4 : 0.6, neck: 0.42, thick: 0.95, hand: 1.1, fingers: 4 })
    const bloom = b.one(['#e0607c', '#e8a03c', '#7a9ae0', '#e8dc60'].map(paint))
    f.trunk((c) => {
      f.gown(c, b.wear, { to: b.young ? 0.5 : 0.42, flare: b.some(0.5, 0.72), off: 0.06 })
      f.collar(c, WHITE, { off: 0.045, high: 0.16 })
      // a cape over it, for the wind at such places
      const cape = [f.over(f.at(0.42), 0.36), f.over(f.at(0.45), 0.36), f.over(f.at(0.75), 0.24), f.over(f.at(1), 0.1), f.over(f.at(1.12), 0.05)] as never as [number, number, number, number][]
      f.wide(cape.map(([y, w, d, z]) => [y, w * 0.82, d, z]))
      c.add(loft(cape, { soft: 2.4, sides: 24 }), deep(b.wear, 0.8)).ink(hem(cape[1], { soft: 2.4 }))
      for (const k of [-1, 1]) c.add(slab([[0, f.at(1.02)], [k * 0.22, f.at(1.1)], [k * 0.22, f.at(0.93)]], f.front(f.at(1), 0.13), 0.07), bloom)
      const [x, y] = [-0.3, f.at(0.8)]
      const z = f.front(y, 0.22) + 0.06
      for (let i = 0; i < 6; i++) { const a = i * 1.047; c.add(ball(0.15, 0.15, 0.08, [x + Math.sin(a) * 0.11, y + Math.cos(a) * 0.11, z], 8), bloom) }
      c.add(ball(0.12, 0.12, 0.1, [x, y, z - 0.03], 8), paint('#f4d860'))
    })
    f.limbs({ sleeve: b.wear, cuff: WHITE, trousers: b.wear, shoes: INK })
    const h = egg({ w: 0.72, d: 0.68, h: 0.72, y: 1.3, soft: 2.4, up: 2.2, jaw: (s) => 1 - 0.1 * Math.max(0, -s) })
    const dark = paint('#4a3450')
    const gum = deep(b.skin, 0.84)
    const head = f.head((c) => {
      c.add(h.solid(26, 13), b.skin)
      // cheekbones, and between them nothing much
      c.add(loft([[0.52, 0.42, 0.44, -0.06], [0.7, 0.5, 0.52, -0.05], [0.92, 0.6, 0.56, -0.04], [1.05, 0.62, 0.56, -0.02]], { soft: 2.8, sides: 22 }), b.skin)
      for (const k of [-1, 1]) {
        c.add(ball(0.3, 0.2, 0.28, [k * 0.55, 0.92, -0.28], 10), b.skin)
        const x = k * 0.29
        c.add(ball(0.58, 0.6, 0.12, [x, 1.2, h.front(x, 1.2) + 0.01], 16), dark)
        crease(c, h, [[k * 0.36, 1.66], [k * 0.44, 1.76], [k * 0.4, 1.84]])
      }
      stare(c, h, { x: 0.28, y: 1.2, r: 0.215, lid: 0.16, skin: deep(b.skin, 0.86), brow: { color: b.old ? paint('#d8ccb4') : INK, w: 0.34, thick: 0.055, up: 0.14, tilt: b.one([0.14, -0.14]) } })
      const z = -0.62
      c.add(slab([[-0.09, 0.8], [0, 0.98], [0.09, 0.8], [0.03, 0.83], [-0.03, 0.83]], z, 0.1), dark)
      // the upper row
      for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.115; c.add(slab([[x - 0.052, 0.62], [x + 0.052, 0.62], [x + 0.045, 0.47 + Math.abs(i - 2.5) * 0.012], [x - 0.045, 0.47 + Math.abs(i - 2.5) * 0.012]], -0.53 + Math.abs(x) * 0.25, 0.08), WHITE) }
      c.add(worm([[-0.36, 0.63, -0.42], [0, 0.65, -0.55], [0.36, 0.63, -0.42]], [0.035, 0.045, 0.035], { sides: 6, steps: 7 }), gum)
      const hat = b.young ? 'none' : b.kind === 'widow' ? 'veil' : 'top'
      if (hat === 'top') { const t = b.some(0.6, 1.05); const r = [[1.76, 0.5, 0.5, 0.05], [1.8, 0.52, 0.52, 0.05], [1.8 + t, 0.6, 0.6, 0.08], [1.84 + t, 0.56, 0.56, 0.08]] as [number, number, number, number][]; c.add(loft([[1.74, 0.88, 0.86, 0.05], [1.8, 0.88, 0.86, 0.05]], { soft: 2, sides: 26 }), b.wear).add(loft(r, { soft: 2, sides: 22 }), b.wear).add(loft([[1.81, 0.54, 0.54, 0.05], [1.97, 0.55, 0.55, 0.055]], { soft: 2, sides: 22 }), bloom).ink(hem([1.8, 0.89, 0.87, 0.05], { soft: 2, sides: 26 }), hem(r[2], { soft: 2, sides: 22 })) }
      if (hat === 'veil') { c.add(h.shell({ low: (a) => (Math.cos(a) > 0.45 ? 1.78 : 0.75), off: 0.07, sides: 28, rows: 6 }), b.wear); for (let i = 0; i < 7; i++) { const a = i * 0.9; c.add(ball(0.27, 0.27, 0.27, [Math.sin(a) * 0.42, 1.98 - (i % 2) * 0.06, -Math.cos(a) * 0.4 + 0.04], 9), i % 2 ? pale(bloom, 0.35) : bloom) } }
      if (hat === 'none') c.add(worm([[0, 1.96, 0.05], [0, 2.14, 0.05]], [0.03, 0.02], { sides: 5 }), INK).add(ball(0.3, 0.3, 0.3, [0, 2.2, 0.05], 9), bloom)
    }, b.young ? 0.7 : 0.68)
    // it hangs on by habit
    const chin = b.part([0, 0.72, 0.05], (c) => {
      c.put({ y: -0.72, z: -0.05 }, () => {
        c.add(worm([[-0.55, 0.78, -0.08], [-0.42, 0.3, -0.34], [0, 0.19, -0.56], [0.42, 0.3, -0.34], [0.55, 0.78, -0.08]], [0.09, 0.13, 0.15, 0.13, 0.09], { sides: 9, steps: 18 }), b.skin)
        for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.11; c.add(slab([[x - 0.045, 0.27 + x * x * 0.6], [x + 0.045, 0.27 + x * x * 0.6], [x + 0.05, 0.42 + x * x * 0.3], [x - 0.05, 0.42 + x * x * 0.3]], -0.58 + Math.abs(x) * 0.45, 0.08), WHITE) }
      })
    }, head)
    if (b.kind !== 'child' && b.roll() < 0.5) f.hold(0, [[0.4, 0, -0.42], [1.45, 0.9, 0.2]] as [Corner, Corner])
    return (m) => {
      const q = f.move(m, { stride: 0.45, sway: 0.05 })
      // clatters when it is amused, which is most of the time
      chin.rotation.x = -(m.say * (0.12 + Math.abs(Math.sin(m.time * 9)) * 0.3) + Math.max(0, q.joy) * 0.08 + q.up * 0.1 + Math.max(0, Math.sin(m.time * 0.7) * 12 - 11) * Math.abs(Math.sin(m.time * 14)) * 0.15)
    }
  },
}
