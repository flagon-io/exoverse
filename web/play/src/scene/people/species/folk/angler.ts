import { type Corner, deep, egg, hem, loft, pale, paint, type Species, step, WHITE, worm } from '@/scene/people/species/kit'
import { arms, bob, eyes, mood, toes } from './kin'

/** Brings a light, and a husband. */
export const angler: Species = {
  name: 'Nadirim', high: 6.3, wide: 1.9, skins: ['#3a3f6a', '#5a3a5f', '#2f5a55', '#7a4038', '#44506a'],
  cloths: ['#d9b25f', '#c9d4dc', '#a8432f', '#5ac8c0'], things: ['bag', 'umbrella', 'watch', 'case', 'mug'],
  make(b) {
    const him = b.kind === 'husband'
    const glow = b.one(['#8ff8e0', '#ffe87a', '#ff9ad8', '#b8ff8a', '#8ac8ff'].map(paint))
    const teeth = b.one(['up', 'all', 'few'])
    const belly = pale(b.skin, 0.28)
    const lights = b.one([3, 4, 5])
    const h = egg({ w: 1.22, h: 1.42, d: 1.18, y: 3.0, z: 0.15, soft: 2.3, up: 2.2, jaw: (s) => 1 - 0.12 * s })
    b.part([0, 0, 0], (c) => {
      c.add(h.solid(28, 16), b.skin)
      // the lower half of the face comes first
      const jaw = egg({ w: 1.1, h: 0.62, d: 0.86, y: 2.35, z: -0.42, soft: 2.4, up: 2.3 })
      c.add(jaw.solid(24, 11), belly)
      const n = teeth === 'few' ? 4 : 7
      const lip = 2.78
      if (teeth !== 'few' || !b.young) for (let i = 0; i < n; i++) { const a = -0.95 + (i / (n - 1)) * 1.9; const [x, , z] = jaw.at(a, lip - 0.08, -0.08); const l = (0.28 + ((i * 5) % 3) * 0.1) * (b.young ? 0.6 : 1); c.add(worm([[x, lip - 0.12, z], [x * 1.02, lip + l, z - 0.03]], [0.095, 0.012], { sides: 6, steps: 2 }), WHITE); if (teeth === 'all' && i < n - 1) c.add(worm([[x + 0.13, lip + 0.38, z + 0.0], [x + 0.14, lip + 0.12, z - 0.04]], [0.06, 0.01], { sides: 5, steps: 2 }), WHITE) }
      c.mouth([0, lip - 0.1, jaw.front(0, lip - 0.1) - 0.06], 1.35, b.one([-0.08, 0.05, -0.02]), { thick: 0.08, open: 0.2, tongue: '#ff7a8a' })
      eyes(c, h, 0.55, 3.55, 0.58, 0.6, { turn: 0.36, out: 0.09, lid: b.old ? 0.32 : 0.16, soft: 2.1, white: pale(glow, 0.72), pupil: [0.34, 0.36] }, { color: deep(b.skin, 0.55), thick: 0.13, up: 0.02 })
      // read from the front to the back it is a name
      for (const k of [-1, 1]) for (let i = 0; i < lights; i++) { const p = h.at(k * (1.15 + i * 0.3), 2.95 - i * 0.12, -0.05); c.add(egg({ w: 0.1, h: 0.1, d: 0.1 }).solid(8, 6).map((g) => g.translate(...p)), glow) }
      c.add(worm([[0, 2.6, 1.0], [0, 2.4, 1.7], [0, 2.5, 2.15]], [0.5, 0.3, 0.14], { sides: 10 }), b.skin)
      for (const [y, l] of [[0.5, 0.9], [0.05, 1.0], [-0.42, 0.85]]) c.add(worm([[0, 2.5 + y * 0.25, 2.0], [0, 2.5 + y * 0.9, 2.0 + l * 0.6], [0, 2.5 + y * 1.6, 2.0 + l]], [0.15, 0.2, 0.03], { sides: 6, steps: 5, flat: 0.35 }), deep(b.skin, 0.75))
      for (const [z, l] of [[-0.05, 0.5], [0.3, 0.72], [0.65, 0.55]]) c.add(worm([[0, 4.2, z + 0.1], [0, 4.3 + l, z + 0.42]], [0.12, 0.02], { sides: 6, steps: 2, flat: 0.5 }), deep(b.skin, 0.75))
      if (b.young) return
      // for the pressure one had, and misses
      const belt = [[1.5, 1.08, 0.98, 0.1], [1.57, 1.12, 1.02, 0.1], [1.95, 1.22, 1.12, 0.1], [2.02, 1.18, 1.08, 0.1]] as [number, number, number, number][]
      c.add(loft(belt, { soft: 2.3, sides: 24 }), b.wear).ink(hem(belt[1], { soft: 2.3 }), hem(belt[2], { soft: 2.3 }))
      for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.325; const [x, z] = [Math.sin(a) * 1.18, -Math.cos(a) * 1.08 + 0.1]; c.add(egg({ w: 0.06, h: 0.06, d: 0.06, y: 1.77 }).solid(6, 5).map((g) => g.translate(x, 0, z)), b.trim) }
      if (!him && b.roll() < 0.6) {
        // he doesn't say much
        const p = h.at(1.75, 2.3, 0.12)
        c.put({ x: p[0], y: p[1], z: p[2], turn: [0, -0.5, -0.5] }, () => { c.add(egg({ w: 0.3, h: 0.24, d: 0.27 }).solid(12, 8), pale(b.skin, 0.2)).add(worm([[0.25, 0, 0], [0.46, 0.08, 0.06], [0.58, 0.02, 0.1]], [0.09, 0.12, 0.02], { sides: 6, flat: 0.5 }), b.skin); c.eye([-0.02, 0.05, -0.27], 0.2, 0.2, { lid: 0.3, white: pale(glow, 0.7) }) })
      }
    })
    const legs = [-1, 1].map((k) => b.part([k * 0.55, 1.75, 0.1], (c) => { c.add(worm([[0, 0, 0], [k * 0.12, -0.8, -0.1], [k * 0.08, -1.55, 0.05]], [0.38, 0.25, 0.18], { sides: 9 }), b.skin); toes(c, [k * 0.08, -1.7, 0.05], 0.72, 0.13, deep(b.skin, 0.75), 4, 0.7) }, b.ground))
    const both = [-1, 1].map((k) => b.part([k * 1.16, 2.7, -0.05], (c) => { c.add(worm([[0, 0, 0], [k * 0.42, -0.35, 0.02], [k * 0.52, -0.85, -0.2], [k * 0.46, -1.15, -0.45]], [0.18, 0.17, 0.14, 0.12], { sides: 9, steps: 10 }), b.skin); for (const t of [-0.5, -0.05, 0.4]) c.add(worm([[k * 0.46, -1.1, -0.42], [k * (0.46 + t * 0.12), -1.35, -0.5 + t * 0.22], [k * (0.42 + t * 0.2), -1.55, -0.62 + t * 0.36]], [0.11, 0.1, 0.03], { sides: 6, steps: 4 }), b.skin).add(worm([[k * (0.46 + t * 0.06), -1.25, -0.46 + t * 0.12], [k * (0.44 + t * 0.12), -1.42, -0.52 + t * 0.24]], [0.12, 0.05], { sides: 5, steps: 1, flat: 0.4 }), deep(b.skin, 0.75)) }))
    const rod: Corner[] = [[0, 0, 0], [0, 0.85, 0.05], [0, 1.4, -0.55], [0, 1.2, -1.25]]
    const lure = him ? null : b.part([0, 4.32, -0.3], (c) => { c.add(worm(rod, [0.13, 0.085, 0.06, 0.05], { sides: 8, steps: 14 }), b.skin); if (b.old) c.add(loft([[0.78, 0.16, 0.16, 0.04], [0.9, 0.16, 0.16, 0.04]], { soft: 2, sides: 9 }), b.wear) })
    const lamp = lure && b.part([0, 1.18, -1.28], (c) => { c.add(egg({ w: 0.24, h: 0.29, d: 0.24, y: -0.24, soft: 2.1, up: 2.1 }).solid(14, 10), glow).add(loft([[-0.03, 0.13, 0.13], [0.06, 0.09, 0.09]], { soft: 2, sides: 9 }), deep(b.skin, 0.75)).add(egg({ w: 0.09, h: 0.12, d: 0.05, y: -0.16, z: -0.21 }).solid(7, 5), WHITE); for (const a of [0.5, 2.6, 4.7]) c.add(worm([[Math.sin(a) * 0.1, -0.48, Math.cos(a) * 0.1], [Math.sin(a) * 0.24, -0.72, Math.cos(a) * 0.24]], [0.035, 0.02], { sides: 5, steps: 2 }), glow) }, lure)
    b.spots.hand = { on: both[1], at: [0.42, -1.6, -0.62], wide: 0.24 }
    return (m) => {
      const q = mood(m)
      step(legs, m)
      arms(both, m)
      bob(b, m, 0.08)
      if (!lure || !lamp) return
      // it hangs where the mood is, and is brighter when there is something to say
      lure.rotation.set(-0.02 + q.shut * -0.3 + q.up * 0.45 - q.low * 0.2 + Math.sin(m.time * 1.1) * 0.05 + Math.sin(m.phase * 2) * 0.05 * m.going, Math.sin(m.time * 0.7) * 0.16, Math.sin(m.time * 0.9) * 0.06)
      lamp.rotation.set(-lure.rotation.x, 0, Math.sin(m.time * 1.6) * 0.14)
      lamp.scale.setScalar(1 + m.say * (0.2 + 0.14 * Math.sin(m.time * 9)) + q.up * 0.3 - q.shut * 0.25)
    }
  },
}
