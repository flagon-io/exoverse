import { ball, block, deep, egg, hem, loft, paint, slab, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, upon } from '@/scene/people/species/figure'

/** The lower jaw is a drawer. He unloads ships, and keeps his lunch, his gloves and one receipt in it. */
export const jaw: Species = {
  name: 'Grunder', high: 5.6, wide: 2, skins: ['#7c9464', '#88986a', '#748c70', '#949a62'],
  cloths: ['#e07a2c', '#d86c28', '#e88a34'],
  make(b) {
    const big = b.young ? 0.72 : b.some(0.94, 1.14)
    const f = figure(b, { hip: b.young ? 0.95 : 1.25, trunk: b.young ? 1.35 : 2.05, shoulders: b.young ? 0.5 : b.some(0.76, 0.9), hips: b.some(0.48, 0.56), depth: 0.4, belly: b.some(0.2, 1), stoop: b.old ? 1.5 : 0.9, neck: 0.12, arm: 1.12, thick: b.young ? 1.1 : 1.45, hand: b.young ? 1.1 : 1.5, stance: 1.1 })
    const jumper = b.one(['#3f4a5e', '#5a4a44', '#4a5a5a'].map(paint))
    const strip = paint('#f0e6b8')
    f.trunk((c) => {
      f.shirt(c, jumper, { low: -0.08, off: 0.03 })
      if (!b.young) {
        f.gown(c, b.wear, { to: f.at(-0.03), flare: 0.02, off: 0.075, gap: 0.42, high: 1.05 })
        for (const t of [0.22, 0.42]) c.add(loft([[f.at(t), ...f.over(f.at(t), 0.09).slice(1)], [f.at(t + 0.07), ...f.over(f.at(t + 0.07), 0.09).slice(1)]] as never, { soft: 2.6, sides: 22, gap: 0.44, thick: 0.03 }), strip)
      }
    })
    f.limbs({ sleeve: jumper, trousers: paint('#6a5c4a'), feet: 'boot', shoes: paint('#4a3a34') })
    const h = egg({ w: 0.62, d: 0.58, h: 0.6, y: 0.98, z: 0.1, soft: 2.7, up: 2.4 })
    const head = f.head((c) => {
      c.add(h.solid(24, 12), b.skin)
      stare(c, h, { x: 0.215, y: 1.16, r: 0.205, pupil: 0.27, brow: { color: deep(b.skin, 0.45), w: 0.4, thick: 0.13, up: 0.02, tilt: -0.1 } })
      c.add(ball(0.26, 0.2, 0.24, upon(h, 0, 0.9, 0.05), 9), deep(b.skin, 0.88))
      for (const k of [-1, 1]) { c.add(egg({ w: 0.09, h: 0.15, d: 0.12, y: 1.02, z: 0.2 }).solid(9, 7).map((g) => g.translate(k * 0.64, 0, 0)), b.skin); crease(c, h, [[k * 0.38, 0.92], [k * 0.26, 0.88], [k * 0.14, 0.91]]) }
      // the upper lip has nothing to meet
      c.add(worm([h.at(-0.8, 0.72, 0.0), h.at(0, 0.7, 0.05), h.at(0.8, 0.72, 0.0)], [0.06, 0.09, 0.06], { sides: 7, steps: 9 }), deep(b.skin, 0.9))
      const on = b.kind === 'foreman' ? 'helmet' : b.young ? 'none' : b.old ? 'beanie' : b.one(['beanie', 'helmet', 'bald', 'none'])
      if (on === 'beanie') { const r = h.shell({ low: () => 1.36, off: 0.07, sides: 26, rows: 5 }); c.add(r, b.one(['#b8443a', '#3f7a8a'].map(paint))).ink(h.edge(() => 1.36, 0.085, 30)) }
      if (on === 'helmet') { const c0 = b.kind === 'foreman' ? WHITE : paint('#e8c83c'); c.add(h.shell({ low: () => 1.36, off: 0.11, sides: 26, rows: 5 }), c0).add(loft([[1.33, 0.78, 0.8, 0.04], [1.39, 0.78, 0.8, 0.04]], { soft: 2.4, sides: 24 }), c0).add(worm([[0, 1.42, -0.62], [0, 1.72, -0.1], [0, 1.42, 0.7]], [0.05, 0.07, 0.05], { sides: 7, steps: 9 }), deep(c0, 0.86)) }
      if (on === 'none') for (const x of [-0.1, 0.06]) c.add(worm([[x, 1.5, 0.1], [x * 2, 1.82, 0.08], [x * 3 + 0.08, 1.84, 0]], [0.04, 0.035, 0.01], { sides: 5 }), paint('#3a3a30'))
    }, 0.86)
    head.position.y += b.young ? 0.12 : 0.05
    // pulled out as far as it goes
    const [w, d, y] = [0.86 * big, 0.92 * big, 0.42]
    const drawer = b.part([0, 0.62, 0.2], (c) => {
      c.put({ y: -0.62, z: -0.2 }, () => {
        const wall = [[y - 0.44, w * 0.66, d * 0.62, 0.02], [y - 0.36, w * 0.88, d * 0.88, -0.1], [y - 0.05, w, d, -0.18], [y + 0.2, w * 0.98, d * 0.98, -0.18], [y + 0.24, w * 0.9, d * 0.9, -0.18]] as [number, number, number, number][]
        c.add(loft(wall, { soft: 2.9, sides: 28 }), b.skin).ink(hem(wall[3], { soft: 2.9, sides: 28 }))
        c.add(loft([[y + 0.18, w * 0.82, d * 0.82, -0.18], [y + 0.25, w * 0.82, d * 0.82, -0.18]], { soft: 2.9, sides: 24 }), paint('#7a3038'))
        // teeth all around the rim, like a fence in the country
        for (let i = 0; i < 9; i++) {
          const a = (i - 4) * 0.33
          const s = 2 / 2.9
          const [x, z] = [w * 0.88 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** s, -0.18 - d * 0.88 * Math.cos(a) ** s]
          const l = [0.2, 0.3, 0.17, 0.24, 0.13, 0.26, 0.2, 0.32, 0.18][i]
          if (i === 3 && b.old) continue
          c.put({ x, y: y + 0.2, z, turn: [0, -a * 0.8, 0] }, () => c.add(slab([[-0.085, 0], [0.085, 0], [0.065, l], [-0.05, l * 0.94]], -0.04, 0.08), i === 5 && !b.young ? paint('#d8ac44') : paint('#f4e8c4')))
        }
        for (const x of [-0.3, 0, 0.3]) c.ink([[x, y - 0.12, -0.2 - d * (1 - Math.abs(x) * 0.1)], [x * 0.9, y - 0.28, -0.16 - d * 0.93]])
        if (b.old) for (const x of [-0.4, -0.15, 0.1, 0.36]) c.add(worm([[x, y - 0.2, -0.1 - d * 0.88], [x * 1.1, y - 0.7, -0.1 - d * 0.8]], [0.13, 0.015], { sides: 7, steps: 4 }), paint('#e8e4d6'))
        if (b.young) return
        // and what is kept in there
        const what = b.one([0, 1, 2])
        if (what === 0) c.add(block(0.5, 0.3, 0.32, [-0.2, y + 0.34, -0.3], { sides: 8 }), paint('#d8b078')).add(block(0.52, 0.07, 0.34, [-0.2, y + 0.38, -0.3], { sides: 8 }), paint('#c84a3a'))
        if (what === 1) for (const [x, l, k] of [[-0.3, 0.5, '#b0b6bc'], [-0.12, 0.62, '#c84a3a'], [0.3, 0.46, '#4a7a9a']] as const) c.add(worm([[x, y + 0.1, -0.35], [x * 1.3, y + 0.2 + l * 0.7, -0.42]], [0.05, 0.07], { sides: 7, steps: 3 }), paint(k))
        if (what === 2) c.add(worm([[0.34, y + 0.1, -0.35], [0.36, y + 0.62, -0.4]], [0.12, 0.12], { sides: 10, steps: 2 }), paint('#3f7a6a')).add(ball(0.18, 0.1, 0.18, [0.36, y + 0.64, -0.4], 8), strip)
      })
    }, head)
    return (m) => {
      const q = f.move(m, { stride: 0.6, sway: 0.09 })
      drawer.rotation.x = -0.03 - m.say * (0.1 + Math.abs(Math.sin(m.time * 8)) * 0.2) - q.up * 0.1 + Math.abs(Math.sin(m.phase)) * 0.05 * m.going
    }
  },
}
