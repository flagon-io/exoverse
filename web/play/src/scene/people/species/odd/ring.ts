import type * as T from 'three'
import { type Corner, deep, type Lump, pale, paint, type Species, step, worm } from '@/scene/people/species/kit'
import { arms, bob, dot, mood } from '@/scene/people/species/folk/kin'

/** There is nothing in the middle, and one can see it. They have made their peace with that, and hang the washing in it. */
export const ring: Species = {
  name: 'Annulan', high: 5.8, wide: 2, skins: ['#7ccaa8', '#6cc0a8', '#8cd0b0', '#78bc94'],
  cloths: ['#e8745c', '#e0684c', '#ec8468'],
  make(b) {
    const R = b.young ? 1.18 : b.some(1.3, 1.48)
    const mid = b.young ? 2.75 : 3.2
    const thick = (a: number) => 0.43 + 0.13 * Math.cos(a + Math.PI) + 0.05 * Math.sin(a * 2 + 1)
    const stripe = b.one(['#f4e6c8', '#3a5a7a', '#f0c850'].map(paint))
    /** Around it from its top: how far, how far out from its middle, and how far to the front. */
    const at = (a: number, off = 0, front = 0): Corner => [Math.sin(a) * (R + off), Math.cos(a) * (R + off) * 1.04, front]
    const tube = (c: Lump, from: number, to: number, more: number, color: T.Color) => { const n = Math.max(6, Math.round((to - from) * 9)); const all = Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n); c.add(worm(all.map((a) => at(a)), all.map((a) => thick(a) + more), { sides: 16, steps: n * 2 }), color) }
    const body = b.part([0, mid, 0], (c) => {
      tube(c, 0, Math.PI, 0, b.skin)
      tube(c, Math.PI - 0.02, Math.PI * 2 + 0.02, 0, b.skin)
      for (const [a, r, k] of [[0.95, 0.11, 0.2], [1.15, 0.07, -0.16], [-1.0, 0.1, 0.12], [-1.25, 0.13, -0.18], [1.35, 0.08, 0.16]]) { const [x, yy] = at(a, k); dot(c, [x, yy, -Math.sqrt(Math.max(0.01, thick(a) ** 2 - k * k)) - 0.004], r, deep(b.skin, 0.84)) }
      // half a jumper, which is all they need. It has no neck, as nobody knew where
      if (!b.young) for (let i = 0; i < 9; i++) { const p = 1.72 + i * 0.316; tube(c, p, p + 0.316, i === 0 || i === 8 ? 0.075 : 0.05, i % 2 ? stripe : b.wear) }
      const z = -(thick(0) + 0.0)
      for (const k of [-1, 1]) {
        const [x, yy] = [k * 0.255, R * 1.04 + 0.12]
        c.eye([x, yy, z + 0.14], 0.5 * (k < 0 ? 1.05 : 0.97), 0.5, { ball: 0.19, pupil: [0.24, 0.26], lid: 0.22 })
        c.brow([x + k * 0.02, yy + 0.27, z + 0.02], 0.36, k * b.one([0.14, -0.12]), deep(b.skin, 0.45), 0.09)
      }
      c.mouth([0, R * 1.04 - 0.25, z + 0.03], 0.42, 0.08, { thick: 0.05, open: 0.4 })
      if (b.old) for (const k of [-1, 1]) c.add(worm([[k * 0.03, R * 1.04 - 0.14, z - 0.02], [k * 0.26, R * 1.04 - 0.18, z - 0.03], [k * 0.46, R * 1.04 - 0.36, z + 0.06]], [0.07, 0.08, 0.01], { sides: 7, steps: 7 }), paint('#f2eee4'))
      else if (b.roll() < 0.6) { const hair = b.one(['#e8a040', '#5a3a5c', '#d05a4a'].map(paint)); for (const [x, t] of [[-0.18, -0.3], [0, 0.05], [0.18, 0.36]]) c.add(worm([[x, R * 1.04 + thick(0) - 0.08, 0], [x + t * 0.4, R * 1.04 + thick(0) + 0.24, 0], [x + t, R * 1.04 + thick(0) + 0.3, -0.05]], [0.12, 0.09, 0.012], { sides: 7, steps: 5 }), hair) }
    })
    // on a line across, where there is a draft
    const wash = b.young || b.roll() > 0.55 ? null : b.part([0, mid + 0.42, 0], (c) => {
      const line = paint('#f4efe2')
      c.add(worm([[-0.86, 0.08, 0], [0, -0.06, 0], [0.86, 0.08, 0]], [0.02, 0.02], { sides: 5, steps: 8 }), line)
      for (const [x, w, color] of [[-0.34, 0.2, paint('#f0c850')], [0.02, 0.2, paint('#f0c850')], [0.4, 0.26, paint('#7a9ad0')]] as const) c.add(worm([[x, -0.03, 0], [x, -0.36, 0], [x - 0.1 * (w < 0.25 ? 1 : 0), -0.5, 0]], [w * 0.45, w * 0.5, w * 0.4], { sides: 8, steps: 5, flat: 0.4 }), color)
    })
    const hands = [-1, 1].map((k) => b.part([k * (R + 0.34), mid + 0.12, 0], (c) => c.arm([[-k * 0.12, 0.06, 0], [k * 0.34, -0.42, 0.04], [k * 0.36, -0.92, -0.14], [k * 0.24, -1.18, -0.42]], 0.13, b.skin, { side: k, size: 0.7, cuff: b.skin })))
    const foot = mid - R * 1.04 - 0.4
    const legs = [-1, 1].map((k) => b.part([k * 0.44, foot, 0], (c) => { c.add(worm([[0, 0.2, 0], [k * 0.06, -foot * 0.4, -0.04], [0, -foot + 0.2, 0]], [0.18, 0.14, 0.12], { sides: 9, steps: 7 }), pale(b.skin, 0.05)); c.shoe([0, -foot + 0.33, 0], 0.88, paint('#4a5a78')) }, b.ground))
    b.spots.hand = { on: hands[1], at: [0.22, -1.52, -0.44], wide: 0.3 }
    return (m) => {
      const q = mood(m)
      step(legs, m)
      arms(hands, m)
      bob(b, m, 0.05)
      // it could roll. It has been told not to indoors
      body.rotation.z = -m.lean * 0.07 + Math.sin(m.time * 0.9) * 0.035
      body.scale.set(1 + q.shut * 0.05 - q.up * 0.05, 1 - q.shut * 0.06 + q.up * 0.05 + Math.sin(m.time * 1.6) * 0.008, 1)
      if (wash) wash.rotation.x = Math.sin(m.time * 1.4) * 0.16 - 0.25 * m.going
    }
  },
}
