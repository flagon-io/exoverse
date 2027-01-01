import { ball, block, deep, egg, hem, loft, pale, paint, type Species, step, WHITE, worm } from '@/scene/people/species/kit'
import { arms, bob, dot, mood } from '@/scene/people/species/folk/kin'

/** No head. There was a choice between that and a larger stomach. The eyes come up from the shoulders, to see what is for afters. */
export const gullet: Species = {
  name: 'Gulpa', high: 5.6, wide: 1.9, skins: ['#e8d070', '#e0c460', '#ecd888', '#d8c878'],
  cloths: ['#7a4a90', '#6c4488', '#84549a'],
  make(b) {
    const fat = b.kind === 'chef' ? 1.16 : b.some(0.9, 1.08)
    const g = egg({ w: 1.12 * fat, h: 1.62, d: 0.86 * fat, y: 2.75, soft: 2.4, up: 2.5, jaw: (v) => 0.98 - 0.16 * Math.max(0, v) })
    const lip = deep(b.skin, 0.8)
    b.part([0, 0, 0], (c) => {
      c.add(g.solid(32, 20), b.skin)
      // a mouth as wide as the matter requires
      c.mouth([0, 2.95, 0], 1.5 * fat, 0.12, { thick: 0.09, open: 0.42, on: g, teeth: paint('#fff4d8') })
      c.add(worm([g.at(-0.95, 3.12, 0.0), g.at(-0.5, 3.15, 0.05), g.at(0, 3.1, 0.06), g.at(0.5, 3.15, 0.05), g.at(0.95, 3.12, 0.0)], [0.04, 0.08, 0.075, 0.08, 0.04], { sides: 8, steps: 18 }), lip)
      for (const k of [-1, 1]) c.ink([g.at(k * 0.98, 3.35, 0.012), g.at(k * 1.08, 3.05, 0.012), g.at(k * 1.0, 2.72, 0.012)])
      if (!b.young) for (const [a, y, r] of [[-0.42, 3.85, 0.13], [-0.2, 4.02, 0.08], [0.5, 3.78, 0.1], [1.6, 3.4, 0.17], [1.9, 3.7, 0.1], [-1.7, 3.6, 0.15], [-1.4, 3.86, 0.08]]) { const [x, yy, z] = g.at(a, y, -0.015); c.put({ x, y: yy, z, turn: [0, -a, 0] }, () => dot(c, [0, 0, 0], r, deep(b.skin, 0.84))) }
      // trousers, up to where there is something to say
      const low = [[1.08, 0.72, 0.6], [1.12, 0.86, 0.7], [1.5, 1.06, 0.84], [2.0, 1.16, 0.92], [2.28, 1.17, 0.94]].map(([y, w, d]) => [y, w * fat, d * fat]) as [number, number, number][]
      c.add(loft(low, { soft: 2.4, sides: 26 }), b.wear).ink(hem([2.26, 1.185 * fat, 0.955 * fat], { soft: 2.4 }))
      for (const k of [-1, 1]) {
        c.add(worm([g.at(k * 1.0, 2.24, 0.06), g.at(k * 1.12, 2.8, 0.03), g.at(k * 1.1, 3.6, 0.03), g.at(k * 1.35, 4.12, 0.02)], [0.085, 0.085], { sides: 7, steps: 14, flat: 0.45 }), deep(b.wear, 0.7))
        dot(c, [k * 0.76 * fat, 2.16, -0.78 * fat], 0.09, WHITE)
      }
      if (b.kind === 'chef') c.add(g.shell({ low: () => 1.35, high: () => 2.55, off: (a) => (Math.cos(a) > 0.1 ? 0.14 : 0), sides: 34, rows: 5 }), WHITE)
      if (b.old) for (const k of [-1, 1]) c.add(worm([g.at(k * 0.08, 3.45, 0.05), g.at(k * 0.5, 3.5, 0.12), g.at(k * 1.0, 3.62, 0.18), g.at(k * 1.12, 3.86, 0.2)], [0.13, 0.15, 0.08, 0.012], { sides: 8, steps: 12 }), paint('#f0ece0'))
      else if (!b.young && b.roll() < 0.5) for (const x of [-0.2, 0, 0.2]) c.add(worm([[x, 4.3, 0], [x * 1.8, 4.62, 0.04]], [0.04, 0.01], { sides: 5, steps: 3 }), paint('#5a4a34'))
    })
    // on stalks, for a second opinion
    const stalks = [-1, 1].map((k) => b.part([k * 0.62 * fat, 4.08, -0.05], (c) => {
      const l = k < 0 ? 0.92 : 0.8
      c.add(worm([[0, -0.1, 0], [k * 0.16, l * 0.5, -0.03], [k * 0.1, l, -0.06]], [0.19, 0.13, 0.12], { sides: 10, steps: 9 }), b.skin)
      c.add(ball(0.66, 0.64, 0.6, [k * 0.1, l + 0.26, 0], 16), b.skin)
      c.eye([k * 0.1, l + 0.28, -0.17], 0.54, 0.52, { ball: 0.19, pupil: [0.24, 0.26], lid: 0.1 })
      c.brow([k * 0.1, l + 0.57, -0.19], 0.4, k * b.one([0.14, -0.14]), deep(b.skin, 0.42), 0.1)
    }))
    const hands = [-1, 1].map((k) => b.part([k * 1.0 * fat, 3.62, 0], (c) => c.arm([[-k * 0.08, 0.1, 0], [k * 0.44, -0.5, 0.05], [k * 0.52, -1.0, -0.2], [k * 0.42, -1.32, -0.5]], 0.17, b.skin, { side: k, size: 0.86, cuff: b.skin })))
    if (!b.young) b.part([0.36, -1.72, -0.72], (c) => { const steel = paint('#c4c9d0'); c.put({ turn: [-0.35, 0, -0.1] }, () => c.add(worm([[0, -0.3, 0], [0, 0.75, 0]], [0.045, 0.035], { sides: 6, steps: 2 }), steel).add(egg({ w: 0.17, h: 0.25, d: 0.05, y: 0.95 }).solid(12, 7), steel)) }, hands[1])
    else b.part([-0.36, -1.75, -0.7], (c) => c.add(block(0.5, 0.36, 0.14, [0, 0, 0], { sides: 9 }), paint('#d8a060')), hands[0])
    const legs = [-1, 1].map((k) => b.part([k * 0.42, 1.3, 0], (c) => { c.add(loft([[-0.92, 0.27, 0.27], [-0.86, 0.29, 0.29], [0.1, 0.34, 0.36]], { soft: 2.4, sides: 13 }), b.wear).ink(hem([-0.87, 0.295, 0.295], { soft: 2.4, sides: 13 })); c.add(loft([[-1.1, 0.13, 0.13], [-0.8, 0.13, 0.13]], { soft: 2, sides: 9 }), pale(b.skin, 0.1)); c.shoe([0, -0.96, 0], 0.94, paint('#5a3a34')) }, b.ground))
    // the small ones are one scale smaller in everything but the mouth
    if (b.young) stalks.forEach((o) => o.scale.setScalar(1.15))
    return (m) => {
      const q = mood(m)
      step(legs, m)
      bob(b, m, 0.08)
      arms(hands, m)
      const belly = m.say * Math.sin(m.time * 9) * 0.02
      b.body.scale.set(1 + belly, 1 - belly, 1 + belly)
      stalks.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(q.shut * 0.4 - q.up * 0.15 + Math.sin(m.phase * 2 - 0.6) * 0.1 * m.going, Math.sin(m.time * 0.8 + i * 0.5) * 0.35, k * (0.08 + q.low * 0.35 - q.mad * 0.2) + Math.sin(m.time * 1.1 + i) * 0.05 + Math.sin(m.phase - 0.6) * 0.1 * m.going) })
    }
  },
}
