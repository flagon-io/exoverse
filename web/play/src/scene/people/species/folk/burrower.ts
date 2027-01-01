import { deep, egg, INK, loft, pale, paint, slab, type Species, step, WHITE, worm } from '@/scene/people/species/kit'
import { arms, bob, eyes, mood } from './kin'

/** Hands like shovels, a nose for company, and a lamp for guests. */
export const burrower: Species = {
  name: 'Tuffin', high: 4.3, wide: 1.5, skins: ['#7a5a44', '#8a8a92', '#c9a878', '#b8683a', '#4a4248', '#d9ccb8'],
  cloths: ['#e8b23a', '#c0432f', '#2f7f7a', '#d9608a', '#4a6ab0'], things: ['lamp', 'mug', 'bag', 'paper', 'case'],
  make(b) {
    const nose = b.one(['long', 'round', 'star'])
    const pattern = b.one(['mask', 'stripe', 'plain', 'blaze'])
    const light = pale(b.skin, 0.6)
    const pink = paint('#f09a8a')
    const aunt = b.kind === 'aunt'
    const wide = aunt ? 1.16 : b.some(0.92, 1.06)
    const paw = b.roll() < 0.3 ? 1 : -1
    const tuft = (c: Parameters<Parameters<typeof b.part>[1]>[0], p: [number, number, number], out: [number, number, number], r: number, color = b.skin) => c.add(worm([p, [p[0] + out[0] * 0.6, p[1] + out[1] * 0.4, p[2] + out[2] * 0.6], [p[0] + out[0], p[1] + out[1], p[2] + out[2]]], [r, r * 0.9, 0.015], { sides: 6, steps: 4 }), color)
    b.part([0, 0, 0], (c) => {
      const h = egg({ w: 1.02 * wide, h: 1.15, d: 0.92 * wide, y: 1.75, z: 0.06, soft: 2.4, up: 2.2, jaw: (s) => 1 - 0.14 * s })
      c.add(h.solid(24, 14), b.skin)
      for (let i = 0; i < 9; i++) { const a = 1.2 + (i / 8) * 3.9; tuft(c, h.at(a, 1.05 + (i % 2) * 0.2, -0.05), [Math.sin(a) * 0.2, -0.36, -Math.cos(a) * 0.2], 0.2) }
      if (b.young) { c.add(egg({ w: 0.66, h: 0.7, d: 0.4, y: 1.6, z: -0.56 }).solid(16, 10), light); return }
      if (aunt) {
        // four pockets, twenty keys
        const low = (a: number) => 0.95 + 0.05 * Math.sin(a * 6)
        c.add(h.shell({ low, high: () => 2.45, off: 0.08, sides: 30 }), b.wear).ink(h.edge(low, 0.1, 34), h.edge(() => 2.45, 0.1, 30)).add(h.shell({ low: () => 1.72, high: () => 1.9, off: 0.12, sides: 28, rows: 2 }), b.trim)
        for (const [i, x] of [-0.34, -0.16, 0.02].entries()) c.add(worm([[x, 1.72, h.front(x, 1.72) - 0.14], [x, 1.4 - i * 0.04, h.front(x, 1.5) - 0.17]], [0.045, 0.045], { sides: 5, steps: 1 }), paint('#ffd84a')).add(slab([[x, 1.32 - i * 0.04], [x + 0.14, 1.32 - i * 0.04], [x + 0.14, 1.44 - i * 0.04], [x, 1.44 - i * 0.04]], h.front(x, 1.4) - 0.17, 0.05), paint('#ffd84a'))
      } else {
        const low = () => 1.18
        c.add(h.shell({ low, high: () => 2.42, off: 0.07, sides: 28 }), b.wear).ink(h.edge(low, 0.09, 30), [2.4, 1.9, 1.2].map((y) => h.at(0.02, y, 0.09)))
        for (const k of [-1, 1]) c.put({ x: k * 0.5, y: 1.62, z: h.front(k * 0.5, 1.62) - 0.09, turn: [0, -k * 0.42, 0] }, () => c.add(slab([[-0.2, -0.22], [0.2, -0.22], [0.2, 0.18], [-0.2, 0.18]], -0.03, 0.08), deep(b.wear, 0.78)).ink([[-0.2, 0.1, -0.04], [0.2, 0.1, -0.04]]))
        c.add(h.shell({ low: () => 2.3, high: () => 2.55, off: 0.12, sides: 24, rows: 2 }), b.trim)
      }
    })
    const legs = [-1, 1].map((k) => b.part([k * 0.5 * wide, 0.85, 0], (c) => { c.add(worm([[0, 0, 0], [k * 0.06, -0.55, -0.04]], [0.36, 0.26], { sides: 9, steps: 3 }), b.skin).sole([k * 0.08, -0.6, -0.02], (c) => { c.add(egg({ w: 0.28, h: 0.17, d: 0.5, y: -0.68, z: -0.22, soft: 2.4 }).solid(12, 8).map((g) => g.translate(k * 0.08, 0, 0)), pink); for (const t of [-0.14, 0, 0.14]) c.add(worm([[k * 0.08 + t, -0.7, -0.62], [k * 0.08 + t * 1.2, -0.76, -0.88]], [0.06, 0.015], { sides: 5, steps: 1 }), light) }) }, b.ground))
    const both = [-1, 1].map((k) => b.part([k * 0.94 * wide, 2.15, -0.06], (c) => {
      const color = k === paw ? light : pink
      c.add(worm([[0, 0, 0], [k * 0.4, -0.32, 0], [k * 0.46, -0.68, -0.24]], [0.25, 0.23, 0.18], { sides: 9 }), b.young ? b.skin : b.wear)
      c.add(egg({ w: 0.2, h: 0.36, d: 0.36, y: -0.98, z: -0.36, soft: 2.6 }).solid(12, 9).map((g) => g.translate(k * 0.46, 0, 0)), color)
      // and what the doors are made with
      for (const t of [-0.26, -0.09, 0.08, 0.25]) c.add(worm([[k * 0.46, -1.22, -0.36 + t], [k * 0.44, -1.5, -0.42 + t * 1.25], [k * 0.36, -1.72, -0.5 + t * 1.3]], [0.085, 0.075, 0.015], { sides: 6, steps: 4 }), WHITE)
    }))
    const head = b.part([0, 2.55, -0.2], (c) => {
      const h = egg({ w: 0.74, h: 0.66, d: 0.66, y: 0.42, soft: 2.3, up: 2.2 })
      c.add(h.solid(22, 13), b.skin)
      const long = nose === 'long' ? 0.62 : nose === 'star' ? 0.42 : 0.3
      const snout = worm([[0, 0.3, -0.45], [0, 0.24, -0.62 - long * 0.5], [0, 0.26, -0.7 - long]], [0.38, 0.29, 0.17], { sides: 12, steps: 7 })
      c.add(snout, pattern === 'plain' ? b.skin : light)
      const tip = -0.74 - long
      if (nose === 'star') for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; c.add(worm([[Math.sin(a) * 0.08, 0.27 + Math.cos(a) * 0.08, tip], [Math.sin(a) * 0.25, 0.27 + Math.cos(a) * 0.25, tip - 0.12]], [0.07, 0.035], { sides: 5, steps: 2 }), pink) }
      else c.add(egg({ w: 0.17, h: 0.13, d: 0.12, y: 0.32, z: tip }).solid(10, 7), nose === 'round' ? INK : pink)
      if (pattern === 'mask') for (const k of [-1, 1]) c.add(egg({ w: 0.32, h: 0.28, d: 0.14, y: 0.56, z: -0.5 }).solid(12, 8).map((g) => g.rotateY(-k * 0.42).translate(k * 0.14, 0, 0.02)), deep(b.skin, 0.4))
      if (pattern === 'stripe' || pattern === 'blaze') c.add(worm([[0, 0.55, h.front(0, 0.55) - 0.0], [0, 0.95, h.front(0, 0.95) + 0.02], [0, 1.08, 0.05], [0, 0.8, 0.56]], pattern === 'blaze' ? [0.18, 0.2, 0.18, 0.1] : [0.07, 0.1, 0.1, 0.05], { sides: 7, steps: 8 }), light)
      eyes(c, h, 0.33, 0.62, 0.36, 0.4, { turn: 0.36, out: 0.11, lid: 0.16, soft: 2.1, pupil: [0.5, 0.54] }, { color: deep(b.skin, 0.4), thick: 0.12, up: 0.02 })
      c.mouth([0, 0.0, h.front(0, 0) - 0.05], 0.48, b.one([0.1, -0.03, 0.05]), { thick: 0.06, open: 0.38 })
      for (const k of [-1, 1]) {
        c.add(egg({ w: 0.2, h: 0.21, d: 0.09, y: 0.95, z: 0.06 }).solid(10, 7).map((g) => g.translate(k * 0.6, 0, 0)), b.skin).add(egg({ w: 0.11, h: 0.12, d: 0.05, y: 0.95, z: -0.02 }).solid(8, 6).map((g) => g.translate(k * 0.6, 0, 0)), pink)
        for (const y of [0.18, 0.3]) c.ink([[k * 0.2, y, tip + 0.16], [k * 0.62, y + (y - 0.24) * 1.6, tip + 0.1]])
        tuft(c, [k * 0.62, 0.3, -0.1], [k * 0.26, -0.24, 0.05], 0.16)
      }
      if (b.old) { for (const x of [-0.22, 0, 0.22]) tuft(c, [x, -0.12, -0.5], [x * 0.3, -0.46, -0.1], 0.13, light) }
      if (b.kind === 'adult') {
        c.add(h.shell({ low: (a) => 0.82 + 0.05 * Math.cos(a), off: 0.09, sides: 26, rows: 5 }), b.trim).ink(h.edge((a) => 0.82 + 0.05 * Math.cos(a), 0.1, 28))
        c.add(loft([[0, 0.17, 0.17], [0.16, 0.14, 0.14]], { soft: 2, sides: 12 }).map((g) => g.rotateX(-Math.PI / 2).translate(0, 1.0, h.front(0, 1.0) - 0.2)), paint('#ffe88a')).add(loft([[0.02, 0.21, 0.21], [0.16, 0.18, 0.18]], { soft: 2, sides: 12 }).map((g) => g.rotateX(-Math.PI / 2).translate(0, 1.0, h.front(0, 1.0) - 0.18)), INK)
      } else if (aunt) c.add(h.shell({ low: (a) => 0.62 - 0.3 * Math.cos(a) * -1 - (Math.cos(a) < 0 ? 0.42 : 0), off: 0.06, sides: 26, rows: 5 }), b.trim).ink(h.edge((a) => 0.62 + 0.3 * Math.cos(a) - (Math.cos(a) < 0 ? 0.42 : 0), 0.075, 28))
      else for (const x of [-0.12, 0.05, 0.18]) tuft(c, [x, 1.02, -0.1], [x * 1.4, 0.3, -0.12], 0.12)
    })
    if (b.young) head.scale.setScalar(1.24)
    b.spots.hand = { on: both[1], at: [0.4, -1.62, -0.5], wide: 0.24 }
    return (m) => {
      const q = mood(m)
      step(legs, m)
      arms(both, m)
      bob(b, m, 0.09)
      // it smells who is there, and then looks
      const sniff = Math.max(0, Math.sin(m.time * 0.7) * 6 - 5) * (1 - m.say)
      head.rotation.set(q.shut * 0.2 - q.up * 0.16 - sniff * (0.12 + 0.04 * Math.sin(m.time * 22)), Math.sin(m.time * 0.6) * 0.22, Math.sin(m.time * 0.9) * 0.04 + m.say * Math.sin(m.time * 5) * 0.05)
    }
  },
}
