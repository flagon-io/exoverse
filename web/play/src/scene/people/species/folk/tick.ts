import { ball, type Corner, deep, egg, INK, loft, pale, paint, slab, type Species, WHITE, worm, step } from '@/scene/people/species/kit'
import { PAIRS } from '@/scene/people/species/gait'
import { crease, stare } from '@/scene/people/species/figure'
import { arms, bob, mood } from './kin'

/** Before a meal it could be pushed under a door. Afterward it is rolled out of one. */
export const tick: Species = {
  name: 'Quaffid', high: 5, wide: 1.8, skins: ['#b0704c', '#a4644a', '#bc805a', '#986250'],
  cloths: ['#c8443c', '#4a78a0', '#c8443c'],
  make(b) {
    const full = b.kind === 'full'
    const t = full ? 1 : b.kind === 'half' ? 0.5 : 0
    const s = b.young ? 0.62 : 1
    const [w, hh, d] = [(1.05 + t * 0.42) * s, (1.22 + t * 0.16) * s, (0.17 + t * 1.2) * s]
    const y = (b.young ? 1.0 : 1.3) + hh
    const g = egg({ w, h: hh, d, soft: 2.1, up: 2.1 })
    const skin = full ? pale(b.skin, 0.22) : b.skin
    const body = b.part([0, y, 0], (c) => {
      c.add(g.solid(32, 18), skin)
      // the plate at the back stays as small as it was
      c.put({ turn: [0, Math.PI, 0] }, () => c.add(g.shell({ low: (a) => (0.72 - 0.5 * Math.max(0, Math.cos(a))) * hh, off: 0.04, sides: 28, rows: 5 }), deep(b.skin, 0.62)))
      for (const k of [-1, 1]) for (const u of full ? [0.28, 0.6] : [0.34, 0.66]) c.ink([-0.7, -0.35, 0, 0.35, 0.65].map((v): Corner => { const x = k * u * w * Math.sqrt(1 - v * v * 0.75); return [x, v * hh, g.front(x, v * hh) - 0.015] }))
      // a napkin that has seen three courses
      const low = (a: number) => (Math.cos(a) < 0.55 ? 0.93 : 0.93 - 0.95 * Math.min(1, (Math.cos(a) - 0.55) / 0.42)) * hh
      c.add(g.shell({ low, off: 0.045, sides: 44, rows: 8 }), WHITE).ink(g.edge(low, 0.06, 60))
      for (const [a, r] of [[-0.2, 0.62], [0.12, 0.44], [0.24, 0.72]]) { const yy = r * hh; const x = Math.sin(a) * 0.9 * s; c.add(ball(0.17 * s, 0.13 * s, 0.05, [x, yy, g.front(x, yy) - 0.05], 8), b.wear) }
    })
    const h = egg({ w: 0.42, d: 0.4, h: 0.42, y: 0.42, soft: 2.3, up: 2.2, jaw: (v) => 1 - 0.12 * Math.max(0, -v) })
    const head = b.part([0, hh * 0.93, -d * 0.28 - 0.05], (c) => {
      c.add(h.solid(20, 11), b.skin)
      stare(c, h, { x: 0.165, y: 0.52, r: 0.17, pupil: 0.27, brow: { color: INK, w: 0.26, thick: 0.05, up: 0.06, tilt: full ? -0.12 : 0.1 } })
      c.mouth([0, 0.17, 0], 0.32, full ? 0.14 : -0.1, { thick: 0.04, open: 0.5, on: h })
      crease(c, h, [[-0.24, 0.32], [-0.16, 0.28], [-0.08, 0.31]], [[0.24, 0.32], [0.16, 0.28], [0.08, 0.31]])
      for (const k of [-1, 1]) c.add(worm([[k * 0.12, 0.08, -0.3], [k * 0.15, -0.06, -0.44], [k * 0.05, -0.16, -0.46]], [0.05, 0.05, 0.015], { sides: 6, steps: 5 }), deep(b.skin, 0.55))
      if (b.old) c.add(h.shell({ low: (a) => 0.45 - 0.05 * Math.cos(a), high: () => 0.62, off: (a) => (Math.cos(a) > 0 ? 0 : 0.07), sides: 20, rows: 3 }), paint('#eeeae0'))
      else if (!b.young) c.add(worm([[-0.36, 0.72, -0.12], [0, 0.83, -0.22], [0.36, 0.72, -0.12]], [0.05, 0.06, 0.05], { sides: 6, steps: 7 }), INK)
      // a hat that is raised to the cook
      if (full) c.add(loft([[0.8, 0.36, 0.36], [0.84, 0.36, 0.36]], { soft: 2, sides: 18 }), INK).add(egg({ w: 0.24, h: 0.22, d: 0.24, y: 0.86, soft: 2.2 }).solid(14, 8), INK)
    }, body)
    // two to hold on with, and four to stand on. When it is full they don't all reach
    const from = (k: number, i: number): Corner => [k * w * [0.62, 0.42][i], -hh * [0.62, 0.8][i], i ? -d * 0.2 : d * 0.25]
    const legs = [-1, 1].flatMap((k) => [0, 1].map((i) => { const [x, yy, z] = from(k, i); const down = y + yy; return b.part([x, down, z], (c) => { c.add(worm([[0, 0, 0], [k * (0.5 + 0.1 * i), down * 0.12, i ? -0.2 : 0.2], [k * (0.66 - 0.3 * i), -down * 0.55, i ? -0.28 : 0.3], [k * (0.72 - 0.36 * i), -down + 0.1, i ? -0.3 : 0.34]], [0.13, 0.12, 0.085, 0.07], { sides: 8, steps: 12 }), deep(b.skin, 0.62)); c.shoe([k * (0.72 - 0.36 * i), -down + 0.24, (i ? -0.3 : 0.34) + 0.04], 0.6, INK) }, b.ground) }))
    const held = [-1, 1].map((k) => b.part([k * w * 0.84, hh * 0.3, -d * 0.3], (c) => {
      c.add(worm([[0, 0, 0], [k * 0.46, -0.24, -0.1], [k * 0.46, -0.72, -0.5], [k * 0.36, -0.66, -0.84]], [0.13, 0.12, 0.09, 0.075], { sides: 8, steps: 12 }), deep(b.skin, 0.62)).hand([k * 0.35, -0.6, -0.86], 0.5, deep(b.skin, 0.7), k)
      const steel = paint('#c2c8d0')
      c.put({ x: k * 0.3, y: -0.82, z: -1.0, turn: [0.5, 0, -k * 0.12] }, () => { c.add(worm([[0, -0.2, 0], [0, 0.42, 0]], [0.04, 0.03], { sides: 6, steps: 2 }), steel); if (k > 0) c.add(slab([[-0.02, 0.36], [0.07, 0.42], [0.07, 0.84], [-0.03, 0.96]], -0.02, 0.04), steel); else { c.add(slab([[-0.11, 0.42], [0.11, 0.42], [0.11, 0.56], [-0.11, 0.56]], -0.02, 0.04), steel); for (const x of [-0.09, 0, 0.09]) c.add(slab([[x - 0.022, 0.5], [x + 0.022, 0.5], [x + 0.016, 0.84], [x - 0.016, 0.84]], -0.02, 0.04), steel) } })
    }, body))
    return (m) => {
      const q = mood(m)
      step(legs, m, { late: PAIRS })
      bob(b, m, 0.09)
      body.rotation.set(-0.05 * m.going, full ? 0 : Math.sin(m.time * 0.5) * 0.1, Math.sin(m.time * 1.2) * 0.02)
      const deepness = 1 + Math.sin(m.time * 1.5) * (full ? 0.02 : 0.06)
      body.scale.set(1, 1, deepness)
      head.rotation.set(q.shut * 0.2 - q.up * 0.15, Math.sin(m.time * 0.8) * 0.3, Math.sin(m.time * 0.9) * 0.05)
      arms(held, m, { swing: 0.2 })
    }
  },
}
