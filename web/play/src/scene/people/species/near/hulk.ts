import { ball, block, type Corner, deep, egg, hem, loft, pale, paint, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, teeth, upon } from '@/scene/people/species/figure'

/** Nine feet of shoulders, with a small head put on somewhere in front. Moves houses, by hand, and never lost a teaspoon. */
export const hulk: Species = {
  name: 'Brogg', high: 9.2, wide: 3, skins: ['#7f9bb0', '#8a94b4', '#78a0a4', '#94a2ac'],
  cloths: ['#d0a040', '#c08a3a', '#b89a58'],
  make(b) {
    const small = b.young ? 0.72 : 1
    const f = figure(b, { hip: b.young ? 1.9 : 2.7, trunk: b.young ? 1.9 : 3.1, shoulders: (b.kind === 'foreman' ? 1.5 : b.some(1.2, 1.4)) * small * (b.young ? 0.72 : 1), hips: b.some(0.72, 0.9) * small, depth: 0.42, belly: b.some(0.4, 1.6) * small, stoop: b.old ? 2.4 : 1.7, neck: 0.1, arm: 1.16, thick: b.young ? 1.7 : 2.35, hand: b.young ? 1.7 : 2.35, fingers: 3, stance: 0.95 })
    const hair = b.old ? paint('#e6e2d8') : b.one(['#3a2f38', '#8a4a30', '#c8a860'].map(paint))
    const guard = b.kind === 'guard'
    const shirt = guard ? paint('#dfe6ee') : b.one(['#efe4cc', '#9a4a3c', '#4a6a70'].map(paint))
    f.trunk((c) => {
      f.shirt(c, shirt, { low: -0.08, off: 0.05, high: 1.08 })
      // dungarees, let out with a sail
      const low: [number, number][] = [[-0.17, 0.08], [-0.05, 0.1], [0.12, 0.1], [0.24, 0.1], [0.35, 0.1], [0.42, 0.1]]
      c.add(loft(low.map(([t, o]) => f.over(f.at(t), o)), { soft: 2.6, sides: 22 }), b.wear).ink(hem(f.over(f.at(0.42), 0.11), { soft: 2.6 }))
      for (const s of [-1, 1]) {
        const x = s * 0.5 * small
        c.add(worm([0.36, 0.55, 0.78, 0.95, 1.04].map((t): Corner => [x * (1 + t * 0.35), f.at(t), f.front(f.at(t), 0.05) + 0.02 + Math.abs(x) * 0.06]), [0.15, 0.15], { sides: 7, steps: 10, flat: 0.45 }), deep(b.wear, 0.82))
        c.add(ball(0.2, 0.2, 0.12, [x * 1.13, f.at(0.4), f.front(f.at(0.4), 0.12)], 9), paint('#e8d8a8'))
      }
      const z = f.front(f.at(0.2), 0.12)
      c.add(block(0.7 * small, 0.6 * small, 0.12, [0, f.at(0.24), z + 0.02], { sides: 10 }), deep(b.wear, 0.82))
      // a pencil, and the piano's screws, so that they aren't lost
      c.add(worm([[0.16 * small, f.at(0.24), z - 0.05], [0.2 * small, f.at(0.24) + 0.48 * small, z - 0.08]], [0.04, 0.04], { sides: 6 }), paint('#d8503a'))
      if (guard) {
        // a badge of brass, with a gate on it: an arch, and what is behind it is blue
        const [y, out] = [f.at(0.6), f.front(f.at(0.6), 0.14)]
        c.add(ball(0.44, 0.44, 0.12, [-0.1, y, out], 18), paint('#e0b040'))
        c.add(block(0.36, 0.46, 0.12, [-0.1, y - 0.02, out - 0.1], { bevel: 0.16 }), paint('#2f7fd0'))
      } else if (!b.young && b.roll() < 0.6) c.add(block(0.42, 0.36, 0.06, [-0.42, f.at(0.06), f.front(f.at(0.06), 0.13) + 0.05], { sides: 6 }), paint('#a85a48'))
    })
    f.limbs({ sleeve: shirt, short: true, trousers: b.wear, feet: 'boot', shoes: paint('#5a4438') })
    const h = egg({ w: 0.7, d: 0.62, h: 0.86, y: 0.86, soft: 2.8, up: 2.5, jaw: (s) => 1 + 0.16 * Math.max(0, -s) - 0.14 * Math.max(0, s) })
    const head = f.head((c) => {
      c.add(h.solid(24, 14), b.skin)
      stare(c, h, { x: 0.215, y: 1.0, r: 0.2, pupil: 0.27, brow: { color: hair, w: 0.44, thick: 0.13, up: 0.03, tilt: b.one([0.12, -0.05]) } })
      c.add(worm([upon(h, -0.42, 1.28, 0.0), upon(h, 0, 1.3, 0.07), upon(h, 0.42, 1.28, 0.0)], [0.05, 0.1, 0.05], { sides: 8, steps: 8 }), b.skin)
      c.add(ball(0.32, 0.27, 0.32, upon(h, 0.01, 0.76, 0.08), 10), deep(b.skin, 0.88))
      c.mouth([0, 0.38, 0], 0.62, 0.1, { thick: 0.055, open: 0.36, on: h })
      if (!b.young) teeth(c, h, [[-0.24, 0.32, 0.12, 0.2], [0.24, 0.32, 0.12, 0.16]], paint('#f2e6c0'))
      for (const k of [-1, 1]) { c.add(egg({ w: 0.1, h: 0.18, d: 0.14, y: 0.88, z: 0.06 }).solid(9, 7).map((g) => g.translate(k * 0.74, 0, 0)), b.skin); crease(c, h, [[k * 0.16, 0.62], [k * 0.36, 0.52], [k * 0.44, 0.34]]) }
      if (guard) {
        // a plain cap: a band, a flat top, and a short peak against lamps
        c.add(h.shell({ low: () => 1.3, off: 0.07, sides: 28, rows: 5 }), b.wear)
        c.add(loft([[1.32, 0.76, 0.7], [1.5, 0.78, 0.72], [1.78, 0.96, 0.88], [1.86, 0.9, 0.82]], { soft: 2.4, sides: 28 }), b.wear)
        c.add(loft([[1.31, 0.79, 0.73], [1.47, 0.8, 0.74]], { soft: 2.4, sides: 28 }), deep(b.wear, 0.6)).ink(hem([1.78, 0.97, 0.89], { soft: 2.4 }))
        c.add(loft([[1.28, 0.6, 0.42, 0.62], [1.36, 0.62, 0.42, 0.6]], { soft: 2.2, sides: 24 }), deep(b.wear, 0.6))
      } else if (b.old) c.add(h.shell({ low: () => 0.05, high: () => 0.55, off: (a) => (Math.cos(a) > -0.2 ? 0.08 : 0), sides: 26, rows: 4 }), hair).add(worm([[0, 0.24, -0.6], [0.06, -0.4, -0.85], [0, -1.2, -0.75]], [0.42, 0.36, 0.02], { sides: 9, steps: 9, flat: 0.5 }), hair)
      else if (b.roll() < 0.6) c.add(h.shell({ low: (a) => (Math.cos(a) > 0.4 ? 1.55 : 0.75) + 0.05 * Math.sin(a * 7), off: 0.06, sides: 28, rows: 5 }), hair)
      else c.add(h.shell({ low: () => 1.3, off: 0.05, sides: 26, rows: 4 }), deep(b.wear, 0.7)).ink(h.edge(() => 1.3, 0.07, 30))
    }, b.young ? 0.86 : 0.92)
    // on the front, as there was no room left between the shoulders
    head.position.set(0, f.at(0.93), f.front(f.at(0.93)) + 0.16)
    if (!b.young && b.kind !== 'foreman' && !guard && b.roll() < 0.7) {
      // tea, in the good china
      f.hold(1, [[0.3, 0, 0.3], [1.5, -0.7, -0.2]])
      const { on, at } = b.spots.hand!
      b.spots.hand = undefined
      b.part([at[0], at[1] - 0.05, at[2] - 0.2], (c) => { const r = [[-0.1, 0.1, 0.1], [0, 0.17, 0.17], [0.14, 0.21, 0.21], [0.15, 0.17, 0.17], [0.06, 0.15, 0.15]] as [number, number, number][]; c.add(loft(r, { soft: 2, sides: 14 }), WHITE).ink(hem([0.14, 0.215, 0.215], { soft: 2 })).add(loft([[0.08, 0.15, 0.15], [0.1, 0.15, 0.15]], { soft: 2, sides: 12 }), pale(paint('#8a5a30'), 0.1)) }, on).rotation.x = -1.4
    }
    return (m) => {
      const q = f.move(m, { stride: 0.42, sway: 0.06 })
      head.rotation.y *= 1.6
      head.rotation.x += 0.08 - q.low * 0.1
    }
  },
}
