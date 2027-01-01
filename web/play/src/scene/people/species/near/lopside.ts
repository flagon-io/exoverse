import { ball, type Corner, deep, egg, hem, loft, pale, paint, type Species, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, upon } from '@/scene/people/species/figure'

/** One arm got everything. The other one holds the tea. Doors are opened for them, mostly out of worry. */
export const lopside: Species = {
  name: 'Heftling', high: 6, wide: 2.4, skins: ['#b0508c', '#a84c94', '#bc5c86', '#a0508a'],
  cloths: ['#3f9aa0', '#368c94', '#4ca4a0'],
  make(b) {
    const k = b.kind === 'other' ? -1 : 1
    const size = b.young ? 0.62 : b.some(0.92, 1.12)
    const f = figure(b, { hip: b.young ? 1.8 : 2.35, trunk: b.young ? 1.15 : 1.5, shoulders: b.some(0.38, 0.44), hips: b.some(0.36, 0.46), depth: 0.28, belly: b.some(0, 0.9), stoop: b.old ? 1.4 : 0.6, neck: 0.42, thick: 0.92, arm: 0.92, hand: 0.95 })
    const white = paint('#f0e8d8')
    f.trunk((c) => {
      f.shirt(c, white, { low: -0.08, off: 0.03 })
      // a waistcoat with one large armhole
      f.gown(c, b.wear, { to: f.at(-0.1), flare: 0.02, off: 0.06, gap: 0.36, high: 1.08 })
      f.buttons(c, paint('#d8ac44'), [0.2, 0.42, 0.64], { x: 0, off: 0.045, r: 0.045 })
      f.belt(c, paint('#5a3a2a'), 0.03, { off: 0.06, high: 0.15, buckle: paint('#d8ac44') })
    })
    f.limbs({ sleeve: white, short: true, trousers: b.wear, shoes: paint('#6a4634'), arms: [-k] })
    // grown for two
    const [y, up, low] = [f.top - 0.02, 1.35 * size, 1.5 * size]
    const big = b.part([k * 0.36, y, f.over(f.top)[3]!], (c) => {
      c.add(ball(1.0 * size, 0.98 * size, 0.94 * size, [k * 0.26 * size, 0.04, 0], 16), white)
      c.add(loft([[-0.42 * size, 0.46 * size, 0.44 * size, 0, k * 0.34 * size], [-0.34 * size, 0.49 * size, 0.47 * size, 0, k * 0.33 * size], [0, 0.48 * size, 0.46 * size, 0, k * 0.28 * size]], { soft: 2.2, sides: 18 }), white).ink(hem([-0.36 * size, 0.495 * size, 0.475 * size, 0, k * 0.33 * size], { soft: 2.2, sides: 18 }))
      c.add(worm([[k * 0.28 * size, -0.1, 0], [k * 0.42 * size, -up * 0.55, 0], [k * 0.4 * size, -up, 0]], [0.4 * size, 0.38 * size, 0.27 * size], { sides: 14, steps: 9 }), b.skin)
    })
    const fore = b.part([k * 0.4 * size, -up, 0], (c) => {
      c.add(worm([[0, 0.1, 0], [k * 0.03, -low * 0.35, -0.02], [0, -low * 0.72, 0]], [0.28 * size, 0.43 * size, 0.29 * size], { sides: 14, steps: 9 }), b.skin)
      const s = size
      const z = -0.44 * s
      // a bell, for every one that was rung until it broke
      if (!b.young) for (let i = 0; i < (b.old ? 3 : 1); i++) { const y = -0.34 * s - i * 0.24 * s; const q = i ? 0.55 : 1; c.ink([[-0.15, 0], [-0.1, 0.05], [-0.09, 0.17], [0, 0.25], [0.09, 0.17], [0.1, 0.05], [0.15, 0], [-0.15, 0]].map(([u, v]): Corner => [0.02 + u * s * q, y + v * s * q, z + Math.abs(u) * 0.2])) }
      for (const t of [0.0, 0.16]) c.ink([[k * 0.34 * s, -0.12 * s - t, -0.1], [k * 0.4 * s, -0.3 * s - t, -0.12], [k * 0.4 * s, -0.46 * s - t, -0.1]])
      c.add(loft([[-low * 0.78, 0.31 * s, 0.31 * s], [-low * 0.75, 0.34 * s, 0.34 * s], [-low * 0.62, 0.36 * s, 0.36 * s], [-low * 0.59, 0.32 * s, 0.32 * s]], { soft: 2, sides: 16 }), paint('#8a4a34'))
      // rests on the knuckles, as somebody has to
      const h = -low * 0.98
      c.add(loft([[h + 0.36 * s, 0.24 * s, 0.26 * s], [h + 0.2 * s, 0.36 * s, 0.42 * s, -0.03], [h - 0.06 * s, 0.39 * s, 0.46 * s, -0.05], [h - 0.16 * s, 0.3 * s, 0.36 * s, -0.05]], { soft: 2.7, sides: 18 }), b.skin)
      for (let i = 0; i < 4; i++) { const q = (-0.38 + i * 0.24) * s; c.add(worm([[k * 0.1 * s, h + 0.04 * s, q], [k * 0.14 * s, h - 0.24 * s, q * 1.02], [-k * 0.16 * s, h - 0.26 * s, q], [-k * 0.24 * s, h - 0.08 * s, q * 0.96]], [0.13 * s, 0.145 * s, 0.13 * s, 0.1 * s], { sides: 9, steps: 8 }), i % 2 ? pale(b.skin, 0.06) : b.skin) }
      c.add(worm([[-k * 0.2 * s, h + 0.24 * s, -0.3 * s], [-k * 0.38 * s, h + 0.04 * s, -0.4 * s], [-k * 0.32 * s, h - 0.16 * s, -0.36 * s]], [0.14 * s, 0.14 * s, 0.1 * s], { sides: 9, steps: 6 }), b.skin)
    }, big)
    const h = egg({ w: 0.62, d: 0.6, h: 0.96, y: 0.98, soft: 2.8, up: 2.4, jaw: (s) => 1 + 0.06 * Math.max(0, -s) - 0.1 * Math.max(0, s) })
    const hair = b.old ? paint('#eeeae0') : b.one(['#2e2830', '#6a3a26', '#d8a850'].map(paint))
    f.head((c) => {
      c.add(h.solid(24, 14), b.skin)
      stare(c, h, { x: 0.24, y: 1.12, r: 0.24, brow: { color: hair, w: 0.44, thick: 0.12, up: 0.05, tilt: b.one([0.1, -0.1]) } })
      c.add(ball(0.34, 0.27, 0.3, upon(h, 0.01, 0.8, 0.09), 10), deep(b.skin, 0.88))
      c.mouth([0, 0.4, 0], 0.5, 0.08, { thick: 0.05, open: 0.4, on: h })
      for (const s of [-1, 1]) { c.add(egg({ w: 0.09, h: 0.17, d: 0.13, y: 0.98, z: 0.06 }).solid(9, 7).map((g) => g.translate(s * 0.64, 0, 0)), b.skin); crease(c, h, [[s * 0.4, 0.84], [s * 0.27, 0.79], [s * 0.16, 0.83]]) }
      const style = b.young ? 'cap' : b.one(['curl', 'cap', 'moustache'])
      if (style === 'moustache' || b.old) for (const s of [-1, 1]) c.add(worm([upon(h, s * 0.02, 0.6, 0.03), upon(h, s * 0.26, 0.56, 0.08), [s * 0.56, 0.64, -0.44], [s * 0.66, 0.82, -0.4]], [0.09, 0.11, 0.06, 0.012], { sides: 8, steps: 9 }), hair)
      if (style === 'cap') c.add(h.shell({ low: (a) => (Math.cos(a) > 0.2 ? 1.62 : 1.2), off: 0.07, sides: 28, rows: 5 }), b.wear).ink(h.edge((a) => (Math.cos(a) > 0.2 ? 1.62 : 1.2), 0.085, 36))
      else c.add(h.shell({ low: (a) => (Math.cos(a) > 0.4 ? 1.6 + 0.12 * Math.sin(a) : 1.0), off: 0.06, sides: 28, rows: 6 }), hair).add(worm([[-0.3, 1.82, -0.3], [0.1, 2.02, -0.4], [0.36, 1.72, -0.46], [0.16, 1.62, -0.6]], [0.1, 0.16, 0.12, 0.02], { sides: 8, steps: 10 }), hair)
    }, b.young ? 0.72 : 0.66)
    if (!b.young) f.hold(0, [[0.35, 0, -k * -0.0 - k * 0.3], [1.4, k * 0.6, 0]] as [Corner, Corner])
    const lean = -k * 0.07
    // the hand goes where a stick would
    const len = up + low
    const reach = Math.max(-1, Math.min(1, (y - 0.16 * size) / (len + 0.12 * size)))
    const out = Math.acos(reach) * 0.55
    return (m) => {
      const q = f.move(m, { stride: 0.42, sway: 0.03 })
      b.body.rotation.z += lean * (1 - m.going * 0.4)
      const p = m.phase + (k > 0 ? Math.PI : 0)
      const wave = Math.max(0, Math.sin(m.time * 0.5) * 9 - 8) * (1 - m.going) + m.say * Math.max(0, Math.sin(m.time * 1.2)) * 0.8
      big.rotation.set(Math.sin(p) * 0.35 * m.going + wave * 0.5, 0, k * (0.12 + out * 0.5) - b.body.rotation.z + k * wave * 0.15)
      fore.rotation.set(0.12 + 0.15 * m.going + wave * 1.2 + q.up * 0.1, 0, -k * (0.1 + out * 0.4))
    }
  },
}
