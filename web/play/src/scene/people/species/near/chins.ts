import { ball, type Corner, deep, egg, hem, loft, pale, paint, type Ring, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, upon } from '@/scene/people/species/figure'

/** Old money. One chin for each generation of it, and they are counted at the door. */
export const chins: Species = {
  name: 'Dewlard', high: 6.4, wide: 1.6, skins: ['#efe0dc', '#ece0d0', '#e4dce6', '#f0d8d4'],
  cloths: ['#7a2a40', '#8a3048', '#6a2444'], things: ['umbrella', 'watch', 'book', 'mug'],
  make(b) {
    const n = b.young ? 2 : b.old ? 7 : 3 + Math.floor(b.roll() * 3)
    const her = b.kind === 'dowager'
    const stack = n * 0.25
    const broad = b.young ? 0.62 : b.some(0.86, 1.06)
    const f = figure(b, { hip: b.young ? 1.7 : 2.55, trunk: b.young ? 1.1 : 1.35, shoulders: 0.36, hips: her ? 0.5 : 0.4, depth: 0.32, belly: b.young ? 0.4 : b.some(0.7, 1.7), stoop: -0.35, neck: 0.38 + stack * 0.62, thick: 0.78, hand: 0.95 })
    const gold = paint('#d8b04a')
    f.trunk((c) => {
      f.shirt(c, paint('#f2e8d6'), { low: 0.0, off: 0.025 })
      f.buttons(c, gold, [0.1, 0.3, 0.5, 0.7], { x: 0.0, off: 0.035, r: 0.04 })
      f.gown(c, b.wear, { to: her ? 0.35 : f.at(-0.62), flare: her ? 0.62 : 0.34, off: 0.07, gap: her ? 0.24 : 0.5 })
      f.lapels(c, pale(b.wear, 0.22), { low: 0.42, off: 0.08, broad: 1.1 })
      // an order, for having been there
      if (!b.young) { c.add(worm([[-0.36, f.at(0.95), f.front(f.at(0.95), 0.1) + 0.05], [0, f.at(0.5), f.front(f.at(0.5), 0.12)], [0.4, f.at(0.12), f.front(f.at(0.12), 0.12) + 0.08]], [0.07, 0.07], { sides: 6, steps: 9, flat: 0.4 }), paint('#5a8a9a')); c.add(ball(0.17, 0.17, 0.08, [-0.2, f.at(0.62), f.front(f.at(0.62), 0.13)], 8), gold) }
    })
    f.limbs({ sleeve: b.wear, cuff: paint('#f2e8d6'), trousers: paint('#efe6d2'), shoes: paint('#3a2a34') })
    f.hold(0, her ? [[0.45, 0, -0.4], [1.5, 0.85, 0.2]] : [[-0.35, 0, -0.36], [0.75, 0.9, 0.55]])
    const h = egg({ w: 0.5, d: 0.52, h: 0.8, y: 0.8, soft: 2.5, up: 2.4, jaw: (s) => 0.94 + 0.14 * Math.max(0, -s) })
    const powder = b.one(['#f6f2ea', '#e8dcea', '#dce4ec'].map(paint))
    f.head((c) => {
      c.add(h.solid(22, 13), b.skin)
      stare(c, h, { x: 0.19, y: 0.96, r: 0.185, pupil: 0.27, lid: 0.3, brow: { color: deep(b.skin, 0.45), w: 0.32, thick: 0.05, up: 0.12, tilt: 0.16 } })
      c.add(ball(0.24, 0.13, 0.05, upon(h, -0.3, 0.6, -0.01), 9), paint('#e8a0a4')).add(ball(0.24, 0.13, 0.05, upon(h, 0.3, 0.6, -0.01), 9), paint('#e8a0a4'))
      c.add(worm([upon(h, 0, 0.92, -0.03), upon(h, 0.0, 0.74, 0.16), upon(h, 0.01, 0.66, 0.24), upon(h, 0.0, 0.6, 0.06)], [0.045, 0.075, 0.08, 0.05], { sides: 8, steps: 8 }), deep(b.skin, 0.94))
      c.mouth([0, 0.36, 0], 0.24, -0.14, { thick: 0.06, open: 0.6, on: h })
      if (her || b.roll() < 0.5) c.add(ball(0.05, 0.05, 0.03, upon(h, 0.24, 0.4, 0.01), 6), paint('#3a2430'))
      crease(c, h, [[-0.3, 0.78], [-0.19, 0.74], [-0.08, 0.77]], [[0.3, 0.78], [0.19, 0.74], [0.08, 0.77]])
      // each wider than the last one, and each with a name
      for (let i = 0; i < n; i++) {
        const t = (i + 1) / n
        const r = 0.42 + (broad * 1.12 - 0.42) * t ** 1.1
        const y = 0.13 - i * 0.25
        const z = -0.05 - 0.16 * t
        // it hangs, at the front more than at the back, and has a dimple where the last one had one
        const ring: Ring[] = [[y - 0.2, r * 0.7, r * 0.66, z + 0.04], [y - 0.17, r * 0.93, r * 0.9, z], [y - 0.07, r * 1.02, r, z - 0.03], [y + 0.07, r * 0.88, r * 0.86, z], [y + 0.17, r * 0.62, r * 0.58, z + 0.03]]
        c.add(loft(ring, { soft: 2.2, sides: 26 }).map((g) => { const p = g.getAttribute('position'); for (let j = 0; j < p.count; j++) { const [x, q] = [p.getX(j), p.getZ(j)]; const front = Math.max(0, -q / r); p.setY(j, p.getY(j) - 0.13 * front * (1 - 0.55 * Math.exp(-((x / (r * 0.16)) ** 2)))) } g.computeVertexNormals(); return g }), i % 2 ? deep(b.skin, 0.94) : b.skin)
      }
      if (!b.young) { const r: Ring = [0.13 - (n - 1) * 0.25 - 0.22, broad * 0.98, broad * 0.94, -0.2]; c.add(worm(hem(r, { soft: 2.2, sides: 22 }).map(([x, y, z]): Corner => [x, y - 0.02, z]), [0.04, 0.04], { sides: 6, steps: 44 }), gold) }
      // powdered, and higher than the ceiling would like
      c.add(h.shell({ low: (a) => (Math.cos(a) > 0.55 ? 1.42 : Math.cos(a) > -0.1 ? 0.86 : 0.4), off: 0.07, sides: 30, rows: 6 }), powder)
      const up = her ? 1.15 : b.young ? 0.2 : b.some(0.2, 0.5)
      c.add(egg({ w: 0.5 + (her ? 0.1 : 0), d: 0.5, h: 0.32 + up * 0.55, y: 1.5 + up * 0.55, z: 0.1, soft: 2.3, up: 2.2, jaw: (s) => 0.9 + 0.12 * s }).solid(20, 11), powder)
      for (const k of [-1, 1]) for (let i = 0; i < (her ? 4 : 2); i++) c.add(worm(Array.from({ length: 11 }, (_, j): Corner => [k * (0.56 + Math.cos(j * 0.63) * 0.12), 0.72 + i * 0.27 + Math.sin(j * 0.63) * 0.12, 0.02]), [0.075, 0.075], { sides: 6, steps: 14 }), powder)
      if (!her && !b.young) c.add(worm([[0, 0.7, 0.58], [0, 0.2, 0.78], [0.04, -0.7, 0.98]], [0.12, 0.14, 0.03], { sides: 8, steps: 8 }), powder).add(ball(0.34, 0.2, 0.14, [0, 0.5, 0.74], 9), b.wear)
      if (b.old) { const z = h.front(0.2, 0.96) - 0.12; c.add(loft([[0, 0.2, 0.2], [0.03, 0.2, 0.2]], { soft: 2, sides: 16 }).map((g) => g.rotateX(-Math.PI / 2).translate(0.19, 0.95, z + 0.03)), WHITE).ink(hem([0, 0.2, 0.2], { soft: 2 }).map(([x, , y]): Corner => [0.19 + x, 0.95 + y, z - 0.01])) }
    }, 0.68)
    return (m) => { f.move(m, { stride: 0.4, sway: 0.06 }) }
  },
}
