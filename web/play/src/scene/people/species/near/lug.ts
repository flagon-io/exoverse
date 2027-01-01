import { ball, type Corner, deep, egg, hem, loft, paint, type Species, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, upon } from '@/scene/people/species/figure'

/** No arms. The ears do that. They hear what they touch, and don't shake hands with just anybody. */
export const lug: Species = {
  name: 'Cochlan', high: 5.6, wide: 2.2, skins: ['#4fa8a0', '#5ab0ac', '#48988c', '#6cb4a0'],
  cloths: ['#b8562e', '#a84c2a', '#c4663a'],
  make(b) {
    const long = b.young ? 0.72 : b.some(0.96, 1.1)
    const f = figure(b, { hip: b.young ? 1.5 : 1.95, trunk: b.young ? 1.1 : 1.5, shoulders: 0.2, hips: b.some(0.5, 0.64), depth: 0.36, belly: b.some(0.3, 1.1), stoop: 0.5, neck: 0.32, thick: 1.05, stance: 0.95 })
    const vest = b.one(['#e8dcc0', '#d8c46a', '#d8d4dc'].map(paint))
    f.trunk((c) => {
      f.shirt(c, vest, { low: 0.2, off: 0.03 })
      for (const t of [0.62, 0.8]) c.ink(hem(f.over(f.at(t), 0.045), { soft: 2.6 }))
      // overalls. The sleeves were the first thing to go
      c.add(loft([[-0.17, 0.05], [-0.05, 0.07], [0.12, 0.07], [0.24, 0.065], [0.35, 0.065], [0.5, 0.065], [0.56, 0.065]].map(([t, o]) => f.over(f.at(t), o)), { soft: 2.6, sides: 20 }), b.wear).ink(hem(f.over(f.at(0.56), 0.075), { soft: 2.6 }))
      for (const s of [-1, 1]) c.add(worm([0.52, 0.7, 0.9, 1.06].map((t): Corner => [s * (0.24 - t * 0.09), f.at(t), f.front(f.at(t), 0.03) + 0.05]), [0.06, 0.06], { sides: 6, steps: 7, flat: 0.5 }), b.wear).add(ball(0.12, 0.12, 0.08, [s * 0.2, f.at(0.52), f.front(f.at(0.52), 0.09) + 0.03], 8), paint('#e8c860'))
      c.add(worm([[-0.17, f.at(0.3), f.front(f.at(0.3), 0.08)], [0.17, f.at(0.3), f.front(f.at(0.3), 0.08)], [0.15, f.at(0.12), f.front(f.at(0.12), 0.08)], [-0.15, f.at(0.12), f.front(f.at(0.12), 0.08)], [-0.17, f.at(0.3), f.front(f.at(0.3), 0.08)]], [0.02, 0.02], { sides: 5, steps: 20 }), deep(b.wear, 0.6))
    })
    f.limbs({ arms: [], trousers: b.wear, feet: 'boot', shoes: paint('#4a4048') })
    const h = egg({ w: 0.72, d: 0.66, h: 0.84, y: 0.86, soft: 2.6, up: 2.4, jaw: (s) => 1 + 0.1 * Math.max(0, -s) - 0.14 * Math.max(0, s) })
    const hair = b.old ? paint('#eceae2') : b.one(['#2f3a50', '#a03a2a', '#e0c070'].map(paint))
    const pink = paint(b.one(['#e89a80', '#d88a90', '#e0a868']))
    const head = f.head((c) => {
      c.add(h.solid(24, 14), b.skin)
      stare(c, h, { x: 0.25, y: 1.02, r: 0.245, brow: { color: hair, w: 0.42, thick: 0.11, up: 0.06, tilt: b.one([0.1, -0.08, 0]) } })
      c.add(worm([upon(h, 0, 0.94, -0.02), upon(h, 0.02, 0.76, 0.14), upon(h, 0.02, 0.62, 0.08)], [0.08, 0.13, 0.12], { sides: 8, steps: 6 }), deep(b.skin, 0.88))
      c.mouth([0.03, 0.38, 0], 0.6, 0.12, { thick: 0.055, open: 0.42, on: h })
      if (!b.young) for (const k of [-1, 1]) crease(c, h, [[k * 0.36, 0.72], [k * 0.25, 0.68], [k * 0.14, 0.71]], [[k * 0.38, 0.54], [k * 0.45, 0.42], [k * 0.42, 0.3]])
      const cut = b.one(['cap', 'tuft', 'side'])
      if (cut === 'cap' && !b.young) { const low = 1.34; c.add(h.shell({ low: () => low, off: 0.06, sides: 28, rows: 5 }), b.wear).ink(h.edge(() => low, 0.075, 30)).add(worm([h.at(-0.75, low + 0.02, 0.05), [0, low + 0.03, -1.12], h.at(0.75, low + 0.02, 0.05)], [0.1, 0.3, 0.1], { sides: 8, steps: 9, flat: 0.25 }), deep(b.wear, 0.8)) }
      else if (cut === 'tuft') for (const [x, t] of [[-0.14, -0.3], [0.02, 0.08], [0.18, 0.4]]) c.add(worm([[x, 1.6, 0], [x + t * 0.4, 1.94, 0], [x + t, 1.98, -0.1]], [0.1, 0.08, 0.01], { sides: 6 }), hair)
      else c.add(h.shell({ low: (a) => (Math.cos(a) > 0.3 ? 1.5 : 1.0), off: 0.06, sides: 28, rows: 5 }), hair)
    }, 0.82)
    // from the side of the head down to a wrist, and a hand on the end of it that hears
    const elbow = 1.25 * long
    const reach = 1.12 * long
    const ears = [-1, 1].map((k) => b.part([k * 0.64, 1.0, 0.04], (c) => {
      c.add(ball(0.42, 0.46, 0.4, [0, 0, 0], 12), b.skin)
      c.add(worm([[0, 0.02, 0], [k * 0.1, -elbow * 0.5, 0], [0, -elbow, 0]], [0.2, 0.36, 0.23], { sides: 11, steps: 10, flat: 0.5 }), b.skin)
      c.add(worm([[k * 0.02, -0.1, -0.09], [k * 0.1, -elbow * 0.5, -0.17], [0, -elbow, -0.09]], [0.08, 0.23, 0.13], { sides: 9, steps: 9, flat: 0.36 }), pink)
    }, head))
    const ends = ears.map((o, i) => { const k = i ? 1 : -1; return b.part([0, -elbow, 0], (c) => {
      c.add(worm([[0, 0.06, 0], [k * 0.03, -reach * 0.5, 0], [0, -reach, 0]], [0.23, 0.25, 0.13], { sides: 11, steps: 9, flat: 0.55 }), b.skin)
      c.add(worm([[0, 0.05, -0.09], [k * 0.03, -reach * 0.45, -0.13], [0, -reach * 0.86, -0.07]], [0.13, 0.14, 0.02], { sides: 9, steps: 8, flat: 0.4 }), pink)
      if (b.old || b.roll() < 0.4) c.add(loft([[-reach + 0.02, 0.17, 0.14], [-reach + 0.12, 0.17, 0.14]], { soft: 2, sides: 12 }), paint('#e0b84a'))
      c.hand([0, -reach + 0.02, 0], 0.62, b.skin, k, 3)
    }, o) })
    b.spots.hand = { on: ends[1], at: [0, -reach - 0.42, -0.05], wide: 0.3 }
    return (m) => {
      const q = f.move(m, { stride: 0.55, sway: 0.07 })
      ears.forEach((o, i) => {
        const k = i ? 1 : -1
        const p = m.phase + (i ? Math.PI : 0)
        const says = m.say * Math.max(0, Math.sin(m.time * 1.4 + i * 2.2) * 1.5)
        const hark = Math.max(0, Math.sin(m.time * 0.45 + i * 2.4) * 8 - 7) * (1 - m.going)
        o.rotation.set(Math.sin(p) * 0.45 * m.going + says * 0.5 - head.rotation.x, 0, k * (0.5 + q.up * 0.5 + says * 0.2 + hark * 0.7 - q.low * 0.12) - head.rotation.z)
        ends[i].rotation.set(0.3 + says * 1.1 + 0.2 * m.going + q.mad * 0.5, 0, -k * (0.42 - says * 0.1 - hark * 1.7))
      })
    }
  },
}
