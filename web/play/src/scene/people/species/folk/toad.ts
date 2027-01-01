import { deep, egg, hem, loft, pale, paint, plate, type Ring, type Species, step, worm } from '@/scene/people/species/kit'
import { arms, dot, eyes, leg, mood, toes } from './kin'

/** A mouth with a body under it, and a throat that says how it is meant. */
export const toad: Species = {
  name: 'Glubbard', high: 4.4, wide: 1.8, skins: ['#7a9a4a', '#4f8a7a', '#b08a4a', '#8a6a9a', '#5a7ab8', '#c9743f'],
  cloths: ['#e8d49a', '#b8577f', '#3a6a7a', '#d9772f', '#efe6d0'], things: ['mug', 'umbrella', 'herring', 'lamp', 'bag'],
  make(b) {
    const bass = b.kind === 'bass'
    const wide = bass ? 1.18 : b.some(0.92, 1.05)
    const belly = pale(b.skin, 0.55)
    const spot = b.one([deep(b.skin, 0.6), pale(b.skin, 0.4), paint('#e8b23a')])
    const pattern = b.one(['warts', 'spots', 'stripe'])
    const sac = b.one(['#ff9a7a', '#ffd86a', '#e87a9a', '#f0f0d0'].map(paint))
    b.part([0, 0, 0], (c) => {
      const h = egg({ w: 1.12 * wide, h: 1.12, d: 0.95, y: 1.95, z: 0.08, soft: 2.3, up: 2.2, jaw: (s) => 1 - 0.16 * s })
      c.add(h.solid(26, 14), b.skin)
      c.add(egg({ w: 0.86 * wide, h: 0.95, d: 0.6, y: 1.8, z: -0.36, soft: 2.3, up: 2.2 }).solid(20, 12), belly)
      if (pattern === 'stripe') for (const a of [2.5, Math.PI, 3.78]) c.add(worm([h.at(a, 2.9, 0), h.at(a, 2.2, 0.03), h.at(a, 1.3, 0)], [0.05, 0.12, 0.04], { sides: 6, flat: 0.6 }), spot)
      else for (const [a, y, r] of [[1.7, 2.4, 0.2], [2.2, 1.8, 0.26], [2.7, 2.6, 0.22], [3.4, 2.0, 0.28], [4.0, 2.6, 0.2], [4.6, 2.2, 0.24], [2.0, 1.4, 0.16], [4.3, 1.6, 0.2]]) c.add(egg({ w: r, h: r * 0.9, d: r }).solid(9, 7).map((g) => g.scale(1, 1, 1).translate(...h.at(a, y, pattern === 'warts' ? -0.04 : -r * 0.72))), spot)
      if (b.young) c.add(worm([[0, 1.3, 0.8], [0.1, 1.0, 1.5], [0.4, 1.1, 2.2], [0.3, 1.5, 2.7]], [0.36, 0.3, 0.24, 0.03], { sides: 9, flat: 0.6 }), b.skin)
      else {
        // a skirt that is kept wet, with a rope for the rank
        const wrap: Ring[] = [[0.82, 1.0 * wide, 0.9, 0.02], [0.88, 1.06 * wide, 0.95, 0.02], [1.3, 1.17 * wide, 1.06, 0.02], [1.62, 1.16 * wide, 1.05, 0.02]]
        c.add(loft(wrap, { soft: 2.3, sides: 24, open: true }), b.wear).ink(hem(wrap[1], { soft: 2.3, sides: 26 }))
        c.add(loft([[1.55, 1.16 * wide, 1.05, 0.02], [1.6, 1.18 * wide, 1.07, 0.02], [1.7, 1.18 * wide, 1.07, 0.02], [1.75, 1.17 * wide, 1.06, 0.02]], { soft: 2.3, sides: 24 }), b.trim)
        for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) c.add(plate(0.2, 0.24, [x * wide, 1.22, -Math.sqrt(1 - (x / 1.2) ** 2) * 1.06], { soft: 2.2, sides: 10, deep: 0.12 }), b.trim)
      }
    })
    const throat = b.part([0, 2.42, -0.72], (c) => { c.add(egg({ w: 0.66, h: 0.5, d: 0.5, y: 0, z: 0, soft: 2.1, up: 2.1 }).solid(18, 11), sac) })
    const legs = [-1, 1].map((k) => b.part([k * 0.72 * wide, 1.15, 0.1], (c) => { leg(c, [k * 0.55, 0.12, -0.25], [k * 0.36, -1.06, -0.1], [0.36, 0.26, 0.13], b.skin, 10); toes(c, [k * 0.36, -1.12, -0.05], 0.7, 0.12, b.skin, 3, 0.55) }, b.ground))
    const both = [-1, 1].map((k) => b.part([k * 1.0 * wide, 2.35, -0.12], (c) => { c.arm([[0, 0, 0], [k * 0.46, -0.34, 0], [k * 0.52, -0.75, -0.22], [k * 0.42, -0.95, -0.52]], 0.17, b.skin, { side: k, size: 0.72, cuff: b.skin }); if (!b.young) c.add(loft([[-0.86, 0.23, 0.23, -0.22, k * 0.52], [-0.72, 0.25, 0.25, -0.2, k * 0.52]], { soft: 2, sides: 11 }), b.trim) }))
    const head = b.part([0, 2.75, -0.1], (c) => {
      const h = egg({ w: 1.12 * wide, h: 0.6, d: 0.86, y: 0.3, soft: 2.4, up: 2.1 })
      c.add(h.solid(26, 13), b.skin)
      for (const k of [-1, 1]) c.add(egg({ w: 0.42, h: 0.42, d: 0.42, y: 0.9, z: -0.2 }).solid(14, 10).map((g) => g.translate(k * 0.58 * wide, 0, 0)), b.skin)
      const top = egg({ w: 1.0 * wide, h: 0.5, d: 0.62, y: 0.92, soft: 2.4 })
      eyes(c, top, 0.6 * wide, 0.94, 0.64, 0.62, { turn: 0.2, out: 0.12, white: paint('#fff0b0'), pupil: [0.62, 0.36], lid: b.old ? 0.34 : 0.18, soft: 2.1 })
      for (const k of [-1, 1]) dot(c, [k * 0.1, 0.52, h.front(k * 0.1, 0.52) - 0.02], 0.035)
      c.mouth([0, 0.2, h.front(0, 0.2) - 0.06], 1.55 * wide, b.one([0.06, -0.05, 0.12]), { thick: 0.08, open: 0.26, tongue: '#e87a8a' })
      if (pattern === 'warts') for (const [x, y] of [[-0.75, 0.42], [0.82, 0.3], [0.3, 0.66], [-0.28, 0.7]]) dot(c, [x * wide, y, h.front(x * wide, y) - 0.04], 0.075, spot)
      // certified
      if (b.old) c.add(loft([[1.0, 0.62, 0.5, 0.18], [1.1, 0.66, 0.54, 0.18], [1.34, 0.4, 0.34, 0.2], [1.4, 0.1, 0.1, 0.2]], { soft: 2.2 }), b.wear)
    })
    if (b.young) head.scale.setScalar(1.12)
    b.spots.hand = { on: both[1], at: [0.42, -1.35, -0.62], wide: 0.26 }
    b.spots.given = { hat: { on: head, at: [0, 1.0, 0.08], wide: 0.44 } }
    return (m) => {
      const q = mood(m)
      step(legs, m)
      // half a hop, out of habit
      const hop = Math.abs(Math.sin(m.phase)) * m.going
      b.body.position.y = m.ride + hop * 0.08 + Math.sin(m.time * 1.8) * 0.012
      b.body.rotation.x = -hop * 0.06
      arms(both, m, { out: hop * 0.15 })
      const full = 0.62 + Math.max(0, Math.sin(m.time * 0.9)) * 0.08 + m.say * (0.45 + 0.3 * Math.sin(m.time * 9)) + q.mad * 0.5 + Math.max(0, q.joy) * 0.12
      throat.scale.set(full * (bass ? 1.35 : 1), full * (bass ? 1.25 : 1), full)
      head.rotation.set(q.shut * 0.12 - q.up * 0.1, Math.sin(m.time * 0.5) * 0.12, Math.sin(m.time * 0.7) * 0.03)
      head.position.y = 2.75 + q.up * 0.18 - q.low * 0.12
    }
  },
}
