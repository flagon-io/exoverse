import type * as T from 'three'
import { ball, block, type Corner, deep, INK, loft, pale, paint, slab, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { mood } from '@/scene/people/species/folk/kin'

/** Goes up when it is happy and down when it isn't, and that is also what it is for. Four people, or one and a piano. */
export const lift: Species = {
  name: 'Elevon', high: 7.2, wide: 1.8, skins: ['#e8b428', '#d8553a', '#4a90b0', '#e08a38'],
  make(b) {
    const [steel, dark] = [paint('#aab2ba'), paint('#3a3f4a')]
    const L = 2.3
    const n = b.kind === 'tall' ? 4 : b.young ? 2 : 3
    b.part([0, 0, 0], (c) => {
      c.add(block(2.5, 0.62, 1.8, [0, 0.72, 0], { sides: 16 }), b.skin)
      for (let i = 0; i < 7; i++) { const x = -1.02 + i * 0.32; c.add(slab([[x, 0.56], [x + 0.16, 0.56], [x + 0.3, 0.86], [x + 0.14, 0.86]], -0.93, 0.05), INK) }
      c.ink([[-1.2, 1.0, -0.86], [1.2, 1.0, -0.86]])
    }, b.ground)
    const wheels = [-1, 1].flatMap((k) => [-1, 1].map((f) => b.part([k * 1.16, 0.42, f * 0.6], (c) => { const t = (r: number, w: number) => loft([[-w, r * 0.86, r * 0.86], [-w * 0.6, r, r], [w * 0.6, r, r], [w, r * 0.86, r * 0.86]], { soft: 2, sides: 16 }).map((g: T.BufferGeometry) => g.rotateZ(Math.PI / 2)); c.add(t(0.42, 0.2), INK).add(t(0.2, 0.23), steel); for (let i = 0; i < 4; i++) c.add(ball(0.05, 0.07, 0.07, [k * 0.24, Math.cos(i * 1.57) * 0.11, Math.sin(i * 1.57) * 0.11], 5), dark) }, b.ground)))
    // the bars, each hung in its middle
    const bars = Array.from({ length: n }, (_, i) => [-1, 1].map((k) => b.part([0, 0, 0], (c) => { for (const z of [-0.62, 0.62]) { c.add(block(L, 0.15, 0.1, [0, 0, z + k * 0.06], { sides: 8, bevel: 0.03 }), i % 2 ? deep(b.skin, 0.84) : b.skin); for (const x of [-L / 2 + 0.08, 0, L / 2 - 0.08]) c.add(ball(0.13, 0.13, 0.07, [x, 0, z + k * 0.06 - 0.07], 8), steel) } if (k > 0) c.add(worm([[0, 0, -0.66], [0, 0, 0.66]], [0.05, 0.05], { sides: 7, steps: 2 }), dark) })))
    const top = b.part([0, 3, 0], (c) => {
      c.add(block(2.6, 0.16, 1.9, [0, 0.08, 0], { sides: 12, bevel: 0.03 }), dark)
      // the face is where the buttons were
      c.add(block(1.5, 1.2, 0.62, [0, 0.82, -0.42], { sides: 16 }), b.skin).add(block(1.24, 0.7, 0.1, [0, 0.98, -0.72], { sides: 14 }), dark)
      for (const k of [-1, 1]) c.eye([k * 0.29, 0.98, -0.8], 0.46, 0.5, { soft: 2.2, pupil: [0.4, 0.44], lid: 0.12, skin: deep(b.skin, 0.8), white: paint('#fff3c0') })
      c.mouth([0, 0.42, -0.755], 0.6, 0.1, { thick: 0.055, open: 0.34 })
      for (const [x, color] of [[-0.6, '#d8443a'], [0.6, '#58b868']] as const) c.add(ball(0.17, 0.17, 0.1, [x, 0.42, -0.74], 9), paint(color))
      // a rail, for the passengers
      const rail = (way: Corner[]) => c.add(worm(way, [0.05, 0.05], { sides: 7, steps: way.length * 5 }), steel)
      for (const k of [-1, 1]) { rail([[k * 1.2, 0.1, 0.82], [k * 1.2, 1.12, 0.82]]); rail([[k * 1.2, 0.1, -0.5], [k * 1.2, 1.12, -0.5]]); rail([[k * 1.2, 1.12, -0.5], [k * 1.2, 1.12, 0.82]]) }
      rail([[-1.2, 1.12, 0.82], [1.2, 1.12, 0.82]]); rail([[-1.2, 0.62, 0.82], [1.2, 0.62, 0.82]])
      // which floor it is
      c.add(block(0.62, 0.36, 0.16, [0, 1.68, -0.42], { sides: 8 }), dark).add(slab([[-0.08, 1.6], [0.08, 1.6], [0, 1.78]], -0.53, 0.04), paint('#ffb84a'))
      if (b.old) c.add(slab([[0.3, 0.55], [0.7, 0.62], [0.66, 0.72], [0.28, 0.65]], -0.76, 0.04), WHITE).add(slab([[0.44, 0.44], [0.52, 0.46], [0.56, 0.84], [0.48, 0.82]], -0.765, 0.04), WHITE)
      if (b.roll() < 0.5) c.add(block(0.5, 0.42, 0.44, [0.62, 0.4, 0.4], { sides: 8 }), paint('#c89a68')).add(slab([[0.58, 0.2], [0.68, 0.2], [0.68, 0.61], [0.58, 0.61]], 0.165, 0.03), pale(b.skin, 0.4))
    })
    const hands = [-1, 1].map((k) => b.part([k * 0.86, 0.72, -0.42], (c) => { c.add(worm([[0, 0, 0], [k * 0.52, -0.3, -0.1], [k * 0.6, -0.82, -0.3], [k * 0.5, -1.0, -0.6]], [0.1, 0.1], { sides: 8, steps: 12 }), steel); for (const t of [-1, 1]) c.add(worm([[k * 0.5, -1.0, -0.6], [k * 0.5 + t * 0.2, -1.08, -0.78], [k * 0.5 + t * 0.06, -1.14, -1.0]], [0.09, 0.08, 0.05], { sides: 7, steps: 6 }), dark); c.add(ball(0.3, 0.3, 0.3, [0, 0, 0], 10), b.skin) }, top))
    b.spots.hat = { on: top, at: [0, 1.42, -0.42], wide: 0.6 }
    let up = 0.4
    return (m) => {
      const q = mood(m)
      // a surprise is a floor and a half
      const want = Math.max(0.22, Math.min(0.98, 0.52 + q.up * 0.5 + Math.max(0, q.joy) * 0.12 - q.low * 0.3 - q.shut * 0.4 + Math.sin(m.time * 0.45) * 0.14 - m.going * 0.2))
      up += (want - up) * Math.min(1, m.seconds * 1.6)
      const a = Math.asin(up * 0.92)
      const h = Math.sin(a) * L
      bars.forEach((pair, i) => pair.forEach((o, j) => { o.position.set(0, 1.08 + h * (i + 0.5), 0); o.rotation.z = (j ? 1 : -1) * a }))
      top.position.set(0, 1.12 + h * n, 0)
      top.rotation.z = Math.sin(m.time * 1.3) * 0.012 * n + Math.sin(m.phase * 2) * 0.02 * m.going
      wheels.forEach((o) => (o.rotation.x -= (m.seconds * m.pace) / 0.42))
      hands.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(m.say * Math.max(0, Math.sin(m.time * 4 + i * 2.4)) * 0.7, 0, k * (0.1 + Math.sin(m.time * 1.4 + i) * 0.03)) })
    }
  },
}
