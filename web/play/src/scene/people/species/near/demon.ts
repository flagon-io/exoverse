import { ball, type Corner, deep, egg, INK, loft, pale, paint, slab, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, teeth, upon } from '@/scene/people/species/figure'

/** From below, nine to five. The horns are real, the lanyard is mandatory, and the heating is still not fixed. */
export const demon: Species = {
  name: 'Brimmer', high: 6.6, wide: 1.6, skins: ['#c0503a', '#b0463c', '#cc6444', '#a84438'],
  cloths: ['#5a606c', '#4c525e', '#6a6e76'], things: ['mug', 'coffee', 'case', 'mug', 'paper'],
  make(b) {
    const her = b.kind === 'head'
    const kind = b.young ? 'buds' : her ? 'tall' : b.one(['curl', 'bull', 'tall', 'stump'])
    const bone = b.one(['#e8d8b0', '#4a3a3a', '#d8b888'].map(paint))
    const f = figure(b, { hip: b.young ? 1.9 : 2.7, trunk: b.young ? 1.2 : 1.6, shoulders: b.old ? 0.42 : b.some(0.44, 0.56), hips: b.some(0.36, 0.46), depth: 0.31, belly: b.young ? 0.2 : her ? 0.2 : b.some(0.3, 1.15), stoop: b.old ? 1.3 : b.some(0.3, 0.7), neck: 0.4, thick: 1.12, hand: 1.08 })
    const tie = b.one(['#e0b03a', '#3a7a7a', '#d8d4c8'].map(paint))
    f.trunk((c) => {
      f.shirt(c, WHITE, { low: 0.0, off: 0.025 })
      f.collar(c, WHITE, { off: 0.05 })
      if (b.young) { f.belt(c, b.wear, 0.02); return }
      f.tie(c, tie, { low: 0.34, off: 0.05, broad: 1.15 })
      if (b.old || b.kind === 'intern') {
        // the jacket is on the chair, to show that it was here
        for (const s of [-1, 1]) c.add(worm([[s * 0.2, f.at(0.0), f.front(f.at(0), 0.02) + 0.02], [s * 0.24, f.at(0.4), f.front(f.at(0.4), 0.02) + 0.03], [s * 0.26, f.at(0.85), f.front(f.at(0.85), 0.02) + 0.05], [s * 0.24, f.at(1.06), 0.02], [s * 0.12, f.at(0.6), 0.36]], [0.04, 0.04], { sides: 6, steps: 14, flat: 0.5 }), deep(b.wear, 0.6))
        f.belt(c, INK, 0.0, { off: 0.05, high: 0.12, buckle: bone })
        return
      }
      f.gown(c, b.wear, { to: f.at(-0.3), flare: 0.1, off: 0.07, gap: 0.3 })
      f.lapels(c, deep(b.wear, 0.85), { low: 0.36, off: 0.08 })
      const z = f.front(f.at(0.72), 0.09)
      c.add(slab([[0.2, f.at(0.62)], [0.36, f.at(0.62)], [0.36, f.at(0.76)], [0.2, f.at(0.76)]], z + 0.02, 0.06), tie)
    })
    f.limbs({ sleeve: b.young || b.old || b.kind === 'intern' ? WHITE : b.wear, cuff: WHITE, trousers: deep(b.wear, 0.86), feet: 'hoof', shoes: paint('#2f2628') })
    if (her) f.hold(0, [[0.3, 0, -0.5], [1.75, 0.75, 0.35]])
    const h = egg({ w: 0.68, d: 0.66, h: 0.98, y: 1, soft: 2.9, up: 2.5, jaw: (s) => 0.95 - 0.13 * Math.max(0, -s) ** 1.6 + (s < -0.4 ? 0.03 : 0), bend: (s) => [0.02 * s, -0.1 * Math.max(0, -s)] })
    const hair = b.old ? paint('#ded8d0') : paint('#2a1f24')
    const head = f.head((c) => {
      c.add(h.solid(24, 14), b.skin)
      stare(c, h, { x: 0.25, y: 1.1, r: 0.25, white: paint('#fff0b8'), brow: { color: hair, w: 0.5, thick: 0.13, up: 0.03, tilt: -0.1 } })
      for (const k of [-1, 1]) crease(c, h, [[k * 0.2, 0.66], [k * 0.36, 0.52], [k * 0.37, 0.34]], [[k * 0.4, 0.84], [k * 0.28, 0.79], [k * 0.15, 0.83]])
      crease(c, h, [[-0.06, 1.3], [-0.05, 1.42]], [[0.05, 1.3], [0.06, 1.44]])
      c.add(worm([upon(h, 0, 1.05, -0.03), upon(h, -0.02, 0.84, 0.13), upon(h, -0.03, 0.72, 0.09)], [0.07, 0.11, 0.1], { sides: 8, steps: 6 }), deep(b.skin, 0.9)).add(ball(0.32, 0.17, 0.2, upon(h, -0.03, 0.71, 0.07), 9), deep(b.skin, 0.9))
      c.mouth([0.01, 0.42, 0], 0.6, b.one([-0.08, 0.05]), { thick: 0.05, open: 0.42, on: h })
      if (!b.young) teeth(c, h, [[-0.2, 0.4, 0.07, 0.13], [0.21, 0.4, 0.07, 0.13]])
      // ears like a goat's, since that is what they are
      for (const k of [-1, 1]) c.add(worm([[k * 0.6, 0.98, 0.05], [k * 0.92, 0.98, 0.08], [k * 1.14, 0.8, 0.1]], [0.09, 0.15, 0.02], { sides: 7, steps: 7, flat: 0.55 }), b.skin)
      const low = (a: number) => { const q = Math.cos(a); return q > 0.5 ? 1.66 : q > -0.1 ? 1.2 : 0.62 }
      const top = b.kind === 'intern' ? 'mop' : her ? 'bob' : b.one(['bald', 'thin', 'full'])
      if (top !== 'bald') c.add(h.shell({ low: (a) => low(a) + (top === 'thin' && Math.cos(a) > -0.2 ? 0.16 : 0) + 0.03 * Math.sin(a * 9), off: 0.05, sides: 30, rows: 6 }), hair)
      if (top === 'mop') for (const [x, z, t] of [[-0.3, -0.42, -0.24], [-0.02, -0.5, 0.05], [0.28, -0.42, 0.3]]) c.add(worm([[x, 1.88, z + 0.3], [x + t * 0.5, 1.95, z - 0.08], [x + t, 1.56, z - 0.24]], [0.16, 0.17, 0.02], { sides: 6, steps: 6 }), hair)
      if (her) for (const k of [-1, 1]) c.add(worm([[k * 0.5, 1.7, 0.05], [k * 0.74, 1.1, 0.12], [k * 0.72, 0.4, 0.08], [k * 0.5, 0.2, 0.0]], [0.16, 0.22, 0.22, 0.06], { sides: 8, steps: 9, flat: 0.7 }), hair)
      if (!her && !b.young && b.roll() < 0.75) c.add(worm([upon(h, 0, 0.2, 0.0), [0, -0.05, -0.64], [0.03, -0.42, -0.56]], [0.12, 0.13, 0.01], { sides: 7, steps: 7 }), hair)
      const horn = (k: number) => {
        const at: Corner = [k * 0.42, 1.62, -0.1]
        const ribs = (way: Corner[], r: number[]) => c.add(worm(way, r, { sides: 9, steps: 16 }), bone)
        if (kind === 'buds') return void c.add(loft([[1.68, 0.13, 0.13, -0.1, k * 0.34], [2.0, 0.05, 0.05, -0.12, k * 0.38]], { soft: 2, sides: 9 }), bone)
        if (kind === 'curl') return void ribs([at, [k * 0.72, 2.02, 0.05], [k * 1.08, 1.8, 0.24], [k * 1.12, 1.3, 0.16], [k * 0.96, 1.16, -0.16], [k * 1.08, 1.36, -0.34]], [0.2, 0.21, 0.18, 0.13, 0.08, 0.01])
        if (kind === 'bull') return void ribs([at, [k * 0.84, 1.78, -0.1], [k * 1.2, 1.98, -0.14], [k * 1.24, 2.44, -0.2]], [0.19, 0.18, 0.13, 0.01])
        // a filing cabinet, years ago
        if (kind === 'stump' && k > 0) return void c.add(worm([at, [k * 0.52, 1.95, -0.06], [k * 0.55, 2.08, -0.02]], [0.19, 0.16, 0.15], { sides: 9, steps: 5 }), bone).add(ball(0.24, 0.05, 0.24, [k * 0.55, 2.1, -0.02], 9), pale(bone, 0.5))
        ribs([at, [k * 0.56, 2.05, 0.04], [k * 0.6, 2.5, 0.22], [k * 0.42, 2.86, 0.26]], [0.18, 0.15, 0.1, 0.01])
      }
      horn(-1); horn(1)
      if (her) { const z = h.front(0.25, 1.05) - 0.14; for (const k of [-1, 1]) c.ink(Array.from({ length: 21 }, (_, i): Corner => [k * 0.26 + Math.sin(i * 0.314) * 0.29, 1.08 + Math.cos(i * 0.314) * 0.26, z - 0.02])); c.ink([[-0.04, 1.12, z - 0.02], [0.04, 1.12, z - 0.02]]) }
    }, b.young ? 0.72 : 0.68)
    // the only part of it that says what it thinks
    const tail = b.part([0, f.at(-0.12), 0.3], (c) => {
      c.add(worm([[0, 0, -0.06], [0.05, -0.35, 0.5], [0.25, -1.0, 0.85], [0.6, -1.05, 1.15], [0.72, -0.55, 1.3]], [0.14, 0.09, 0.07, 0.055, 0.04], { sides: 8, steps: 16 }), b.skin)
      c.put({ x: 0.73, y: -0.5, z: 1.31, turn: [0.2, 0.5, -0.2] }, () => c.add(slab([[0, 0.42], [-0.22, 0.02], [-0.06, 0.06], [0, -0.06], [0.06, 0.06], [0.22, 0.02]], -0.03, 0.07), deep(b.skin, 0.7)))
    })
    void head
    return (m) => {
      const q = f.move(m, { stride: 0.5, sway: 0.045 })
      tail.rotation.set(q.up * 0.4 - q.low * 0.3, Math.sin(m.time * 1.1) * 0.25 + q.mad * Math.sin(m.time * 7) * 0.5 + Math.sin(m.phase) * 0.2 * m.going, Math.max(0, q.joy) * Math.sin(m.time * 3) * 0.1)
    }
  },
}
