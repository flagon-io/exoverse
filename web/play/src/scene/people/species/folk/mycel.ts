import type * as T from 'three'
import { deep, egg, hem, loft, pale, paint, type Species, worm, step } from '@/scene/people/species/kit'
import { AROUND } from '@/scene/people/species/gait'
import { mood } from './kin'

/** Several heads on one pair of roots. The tallest talks, and the others look as if they knew better. */
export const mycel: Species = {
  name: 'Loamkin', high: 5.2, wide: 1.8, skins: ['#e0c89a', '#c0a8c8', '#e8dcc8', '#d9a07a', '#a8b89a'],
  cloths: ['#a8432f', '#7a5a9a', '#d98a2f', '#5a7a5a', '#e8c04a', '#4a5a8a'],
  make(b) {
    const form = b.one(['bell', 'plate', 'button', 'ear'])
    const cap = b.wear
    const spots = b.roll() < 0.5
    const many = b.young ? 2 : b.old ? 7 : 3 + Math.floor(b.roll() * 3)
    const gill = pale(b.skin, 0.4)
    b.part([0, 0, 0], (c) => {
      // what holds them together, with the garden on it
      const h = egg({ w: 1.25, h: 0.62, d: 1.05, y: 1.05, z: 0.1, soft: 2.2, up: 2 })
      c.add(h.solid(24, 11), deep(b.skin, 0.72))
      for (const [a, y, r] of [[-0.8, 1.1, 0.34], [0.5, 1.2, 0.3], [2.4, 1.2, 0.36], [4.0, 1.1, 0.3]]) c.add(egg({ w: r, h: r * 0.55, d: r }).solid(9, 6).map((g) => g.translate(...h.at(a, y, -0.08))), paint('#6a8a4a'))
      if (b.old) for (const k of [-1, 1]) for (const [y, z, r] of [[1.05, 0.3, 0.5], [1.4, 0.2, 0.36]]) { c.add(loft([[y - 0.08, r * 0.7, r * 0.6, z, k * 1.1], [y + 0.02, r, r * 0.85, z, k * 1.12], [y + 0.08, r * 0.96, r * 0.8, z, k * 1.12]], { soft: 2, sides: 14 }), cap); if (y > 1.2) c.add(loft([[y + 0.08, 0.11, 0.11, z, k * 1.2], [y + 0.32, 0.13, 0.13, z, k * 1.2]], { soft: 2, sides: 9 }), paint('#fffdf4')) }
    })
    const legs = [[-0.62, -0.3], [0.62, -0.3], [0.5, 0.62], [-0.5, 0.62]].map(([x, z]) => b.part([x, 0.85, z], (c) => { c.add(worm([[0, 0, 0], [x * 0.5, -0.45, z * 0.4], [x * 0.75, -0.76, z * 0.8], [x * 1.25, -0.78, z * 1.5]], [0.32, 0.24, 0.16, 0.03], { sides: 8, steps: 9 }), b.skin).add(worm([[x * 0.6, -0.6, z * 0.6], [x * 0.9, -0.78, z * 0.2], [x * 1.3, -0.79, z * -0.1]], [0.13, 0.1, 0.02], { sides: 6 }), b.skin) }, b.ground))
    const all: T.Group[] = []
    const spot: [number, number, number, number][] = [[0, 0, 2.55, 1], [-0.8, -0.25, 1.35, 0.72], [0.85, -0.2, 1.62, 0.76], [0.35, -0.62, 0.62, 0.5], [-0.45, 0.6, 1.9, 0.62], [0.62, 0.55, 2.15, 0.6], [-0.36, -0.72, 0.42, 0.4]]
    for (const [i, [x, z, tall, size]] of spot.slice(0, many).entries()) {
      const long = tall * (i ? b.some(0.85, 1.1) : b.young ? 0.72 : 1)
      all.push(b.part([x, 1.25, z], (c) => {
        const r = 0.36 * size
        c.add(loft([[-0.2, r * 1.5, r * 1.5], [0.15, r * 1.12, r * 1.12], [long * 0.6, r, r], [long, r * 1.05, r * 1.05]], { soft: 2.1, sides: 14 }), b.skin)
        const [w, y] = [size * (form === 'plate' ? 1.05 : form === 'bell' ? 0.78 : form === 'button' ? 0.74 : 0.84), long]
        c.put({ x: 0, y, turn: [form === 'ear' ? -0.42 : 0.04, 0, x * -0.08] }, () => {
          const k = size
          const rows: [number, number, number][] = form === 'bell' ? [[-0.35 * k, w * 1.04, w * 1.04], [-0.28 * k, w * 1.06, w * 1.06], [0.15 * k, w * 0.86, w * 0.86], [0.62 * k, w * 0.5, w * 0.5], [0.95 * k, w * 0.08, w * 0.08]] : form === 'plate' ? [[-0.04 * k, w * 0.96, w * 0.96], [0.06 * k, w, w], [0.2 * k, w * 0.86, w * 0.86], [0.34 * k, w * 0.4, w * 0.4], [0.38 * k, 0.05, 0.05]] : form === 'button' ? [[-0.2 * k, w * 0.86, w * 0.86], [-0.05 * k, w, w], [0.3 * k, w * 0.92, w * 0.92], [0.6 * k, w * 0.55, w * 0.55], [0.7 * k, 0.05, 0.05]] : [[-0.1 * k, w * 0.6, w * 0.3], [0.0, w * 0.95, w * 0.55], [0.3 * k, w, w * 0.6], [0.7 * k, w * 0.72, w * 0.42], [0.92 * k, w * 0.2, w * 0.14]]
          c.add(loft(rows, { soft: 2, sides: 22 }), cap).add(loft([[rows[0][0] - 0.03, w * 0.8 * (form === 'ear' ? 0.6 : 1), w * 0.8 * (form === 'ear' ? 0.4 : 1)], [rows[0][0] + 0.02, w * 0.84 * (form === 'ear' ? 0.7 : 1), w * 0.84 * (form === 'ear' ? 0.4 : 1)]], { soft: 2, sides: 18 }), gill).ink(hem([rows[1][0], rows[1][1] + 0.01, rows[1][2] + 0.01], { soft: 2, sides: 24 }))
          if (spots) for (const [a, t] of [[-0.5, 0.45], [0.5, 0.6], [2, 0.4], [3.4, 0.55], [4.8, 0.45]]) { const [p, q] = [rows[2], rows[3]]; const rr = p[1] + (q[1] - p[1]) * t; const d = p[2] + (q[2] - p[2]) * t; c.add(egg({ w: 0.13 * k, h: 0.09 * k, d: 0.13 * k }).solid(8, 6).map((g) => g.translate(Math.sin(a) * rr, p[0] + (q[0] - p[0]) * t, -Math.cos(a) * d)), gill) }
        })
        const front = -r * 1.06
        const at = long - (form === 'bell' ? 0.62 : 0.42) * size
        if (!i) {
          for (const k of [-1, 1]) c.eye([k * 0.2, at, front - 0.05], 0.36, 0.4, { lid: 0.18, soft: 2.2 }).brow([k * 0.2, at + 0.27, front - 0.07], 0.34, 0, deep(b.skin, 0.5), 0.085)
          c.mouth([0.01, at - 0.42, front - 0.06], 0.38, b.one([0.05, -0.05]), { thick: 0.055, open: 0.4 })
          for (const y of [0.5, 0.75]) c.add(loft([[y, r * 1.16, r * 1.16], [y + 0.05, r * 1.32, r * 1.32], [y + 0.2, r * 1.3, r * 1.3], [y + 0.24, r * 1.12, r * 1.12]], { soft: 2, sides: 15 }), y > 0.6 ? b.trim : cap)
        } else {
          // the others have one eye each, which is enough to disapprove
          if (i % 2 || size < 0.55) c.eye([0, at, front - 0.04], 0.42 * size + 0.08, 0.44 * size + 0.08, { lid: 0.24, soft: 2.1 })
          else for (const k of [-1, 1]) c.eye([k * 0.15 * size * 1.5, at, front - 0.04], 0.36 * size, 0.4 * size, { lid: 0.2, soft: 2.1 })
          if (long > 1.2) c.mouth([0, at - 0.36 * size, front - 0.05], 0.26 * size + 0.05, i % 2 ? -0.1 : 0.05, { thick: 0.045, open: 0.18 })
          if (long > 0.9) c.add(loft([[0.3, r * 1.14, r * 1.14], [0.34, r * 1.28, r * 1.28], [0.46, r * 1.26, r * 1.26], [0.5, r * 1.1, r * 1.1]], { soft: 2, sides: 13 }), i % 2 ? b.trim : pale(b.wear, 0.4))
        }
      }))
    }
    return (m) => {
      const q = mood(m)
      step(legs, m, { late: AROUND, most: 0.3 })
      b.body.position.y = m.ride
      all.forEach((o, i) => {
        const late = i * 0.9
        o.rotation.set(Math.sin(m.phase - late) * 0.06 * m.going + (i ? 0 : q.shut * 0.14 - q.up * 0.1), i ? Math.sin(m.time * 0.5 + late) * 0.35 - spot[i][0] * -0.35 * m.say : Math.sin(m.time * 0.4) * 0.14, Math.sin(m.time * 1.1 + late) * 0.045 + (i ? -spot[i][0] * 0.05 : m.say * Math.sin(m.time * 4.6) * 0.05))
        // whoever is startled is taller, and whoever is worried is not
        const s = 1 + q.up * 0.1 - q.low * 0.12 + Math.sin(m.time * 1.6 + late) * 0.008
        o.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s))
      })
    }
  },
}
