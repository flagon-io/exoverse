import { type Corner, deep, egg, hem, loft, pale, paint, type Species, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, upon } from '@/scene/people/species/figure'

/** Thinks so much that it shows. The collar is on doctor's orders, and in winter there is a hat for it, by two people. */
export const fold: Species = {
  name: 'Mullwit', high: 6.1, wide: 1.5, skins: ['#e6a49e', '#dc9a9c', '#eab0a0', '#d48e94'],
  cloths: ['#8a8d94', '#7c8088', '#989aa0'], things: ['book', 'paper', 'umbrella', 'book', 'mug'],
  make(b) {
    const [wide, tall] = [b.young ? 0.86 : b.old ? 1.28 : b.some(0.98, 1.18), b.young ? 0.8 : b.some(0.92, 1.18)]
    const lobes = b.kind === 'double'
    const f = figure(b, { hip: b.young ? 1.9 : 2.45, trunk: b.young ? 1.15 : 1.4, shoulders: b.some(0.34, 0.4), hips: b.some(0.36, 0.44), depth: 0.27, belly: b.young ? 0 : b.some(0.1, 0.7), stoop: 0.5, neck: 0.36, thick: 0.92 })
    const trim = b.one(['#d8b85a', '#5a8a90', '#a85a5a'].map(paint))
    f.trunk((c) => {
      f.shirt(c, b.wear, { low: -0.14, off: 0.045 })
      // buttoned at the side, since nothing goes over the head
      c.ink([0.0, 0.3, 0.6, 0.9, 1.1].map((t): Corner => [-0.17, f.at(t), f.front(f.at(t), 0.035)]))
      f.buttons(c, trim, [0.05, 0.35, 0.65, 0.95], { x: -0.23, off: 0.05, r: 0.042 })
      f.belt(c, deep(b.wear, 0.7), 0.06, { off: 0.075, high: 0.1, buckle: trim })
      const y = f.top + 0.3
      const z = f.over(y)[3]!
      const ring = [[y - 0.16, 0.3, 0.3, z], [y - 0.08, 0.44, 0.42, z - 0.02], [y + 0.1, 0.46, 0.44, z - 0.04], [y + 0.18, 0.34, 0.34, z - 0.05]] as [number, number, number, number][]
      c.add(loft(ring, { soft: 2, sides: 22 }), paint('#eee6d4')).ink(hem([y + 0.01, 0.465, 0.445, z - 0.03], { soft: 2, sides: 22 }))
    })
    f.limbs({ sleeve: b.wear, trousers: deep(b.wear, 0.78), shoes: paint('#5a4a44') })
    if (b.old || (!b.young && b.roll() < 0.3)) f.hold(0, [[0.75, 0, -0.55], [2.15, 0.5, 0.35]])
    const h = egg({ w: 0.56, d: 0.58, h: 0.78, y: 0.76, soft: 2.7, up: 2.5, jaw: (s) => 0.98 - 0.16 * Math.max(0, -s) })
    const vein = deep(b.skin, 0.78)
    const head = f.head((c) => {
      c.add(h.solid(22, 13), pale(b.skin, 0.12))
      stare(c, h, { x: 0.215, y: 0.84, r: 0.205, pupil: 0.27, brow: { color: deep(b.skin, 0.5), w: 0.4, thick: 0.1, up: 0.0, tilt: -0.14 } })
      c.add(worm([upon(h, 0, 0.8, -0.03), upon(h, 0.02, 0.62, 0.11), upon(h, 0.03, 0.55, 0.06)], [0.04, 0.075, 0.07], { sides: 7, steps: 5 }), deep(b.skin, 0.92))
      c.mouth([0.01, 0.31, 0], 0.38, -0.1, { thick: 0.045, open: 0.45, on: h })
      for (const k of [-1, 1]) { crease(c, h, [[k * 0.34, 0.62], [k * 0.22, 0.57], [k * 0.12, 0.61]], [[k * 0.16, 0.46], [k * 0.27, 0.36], [k * 0.27, 0.24]]); c.add(egg({ w: 0.07, h: 0.17, d: 0.12, y: 0.72, z: 0.05 }).solid(9, 7).map((g) => g.translate(k * 0.58, 0, 0)), b.skin) }
    }, 0.7)
    // the rest of the head. It starts above the brows, and goes on
    const dome = b.part([0, 1.06, 0.06], (c) => {
      const n = lobes ? 3 : 2
      for (let i = 0; i < n; i++) {
        const k = i - (n - 1) / 2
        const g = egg({ w: (lobes ? 0.62 : 0.74) * wide, h: 0.86 * tall, d: 1.0 * wide, y: 0.68 * tall, z: 0.16, soft: 2.2, up: 2.1 })
        c.put({ x: k * (lobes ? 0.78 : 0.86) * wide }, () => {
          c.add(g.solid(18, 11), vein)
          for (const [j, t] of [-0.62, -0.22, 0.2, 0.58].entries()) {
            const [y, m] = [g.y + g.h * t, 22]
            c.add(worm(Array.from({ length: m + 1 }, (_, u): Corner => { const a = (u / m) * 6.283 + j * 0.7; return g.at(a, y + Math.sin(a * 4 + j * 2.1 + i) * 0.13 * tall, -0.035) }), [0.17, 0.15, 0.18, 0.16, 0.17], { sides: 7, steps: 44 }), j % 2 ? pale(b.skin, 0.1) : b.skin)
          }
          c.add(worm([g.at(0.4, g.y + g.h * 0.82, 0), g.at(1.9, g.y + g.h * 0.9, 0.02), g.at(3.6, g.y + g.h * 0.84, 0)], [0.1, 0.2, 0.1], { sides: 7, steps: 9 }), b.skin)
        })
      }
      // where it works hardest it throbs
      for (const [x, s] of [[-0.7, 1], [0.8, -1]]) c.add(worm([[x * wide, 0.1, -0.62 * wide], [(x + s * 0.12) * wide, 0.36, -0.82 * wide], [(x - s * 0.02) * wide, 0.62, -0.84 * wide]], [0.012, 0.045, 0.012], { sides: 6, steps: 7 }), paint('#9a5a8a'))
      if (b.old) for (const [a, l] of [[1.4, 0.4], [-1.4, 0.36], [2.4, 0.42], [-2.4, 0.4]]) c.add(worm([[Math.sin(a) * 0.9 * wide, 0.0, -Math.cos(a) * 0.8 * wide], [Math.sin(a) * 1.15 * wide, -0.1, -Math.cos(a) * 1.05 * wide], [Math.sin(a) * 1.25 * wide, -0.1 - l, -Math.cos(a) * 1.1 * wide]], [0.12, 0.13, 0.01], { sides: 6, steps: 5 }), paint('#eeeae0'))
    }, head)
    return (m) => {
      const q = f.move(m, { stride: 0.45, sway: 0.04 })
      // when the feet stop, that goes on for a while
      dome.rotation.set(Math.sin(m.phase * 2 - 1) * 0.05 * m.going, 0, Math.sin(m.phase - 0.7) * 0.1 * m.going + Math.sin(m.time * 1.1) * 0.02)
      const t = 1 + Math.sin(m.time * 2.4) * 0.008 + q.mad * 0.05 + m.say * Math.sin(m.time * 9) * 0.01
      dome.scale.set(t, 2 - t, t)
    }
  },
}
