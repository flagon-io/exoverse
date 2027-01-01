import { type Corner, deep, egg, hem, loft, pale, paint, type Species, worm, step } from '@/scene/people/species/kit'
import { bob, dot, eyes, mood, toes } from './kin'

/** The beak says what they do for a living, and the crest what they think of it. */
export const wader: Species = {
  name: 'Stiltern', high: 7.0, wide: 1.4, skins: ['#f0ece0', '#7a8a9a', '#e08a7a', '#c0432f', '#5a7a8a', '#b8a088'],
  cloths: ['#2f5a6a', '#e8b23a', '#7a3a5a', '#4a4a6a', '#c9542f'], things: ['case', 'watch', 'book', 'umbrella', 'herring'],
  make(b) {
    const beak = b.one(['spoon', 'needle', 'hook', 'nib'])
    const crest = b.one(['fan', 'plume', 'brush'])
    const bill = b.one(['#ffb03a', '#3a3a4a', '#e8705a', '#8ab0a0'].map(paint))
    const tip = b.one([deep(b.skin, 0.4), deep(b.wear, 0.8), paint('#2f2a3c')])
    const long = b.young ? 0.5 : b.some(0.9, 1.1)
    const downy = b.young ? pale(b.skin, 0.35) : b.skin
    b.part([0, 0, 0], (c) => {
      const h = egg({ w: 0.82, h: 0.88, d: 1.12, y: 3.35, z: 0.25, soft: 2.3, up: 2.2, bend: (s) => [0, -0.24 * s] })
      c.add(h.solid(24, 13), downy)
      if (b.young) return void Array.from({ length: 9 }, (_, i) => { const a = 1.1 + (i / 8) * 4.1; const p = h.at(a, 2.95 + (i % 2) * 0.4, -0.05); c.add(worm([p, [p[0] * 1.25, p[1] + 0.06, p[2] + 0.12], [p[0] * 1.35, p[1] - 0.16, p[2] + 0.3]], [0.24, 0.18, 0.02], { sides: 6, steps: 4 }), downy) })
      for (const x of [-0.24, 0, 0.24]) c.add(worm([[x * 0.6, 3.2, 1.15], [x, 2.9, 1.7], [x * 1.7, 2.45, 2.05]], [0.18, 0.2, 0.03], { sides: 7, flat: 0.5 }), tip)
      // a waistcoat for work, pinned with the guild
      const low = (a: number) => 2.85 + 0.22 * Math.cos(a)
      c.add(h.shell({ low, high: () => 4.05, off: 0.06, sides: 28 }), b.wear).ink(h.edge(low, 0.075, 30), h.edge(() => 4.05, 0.075, 28), [4.0, 3.6, 3.15].map((y) => h.at(0.03, y, 0.08)))
      for (const y of [3.8, 3.45]) dot(c, [0.16, y, h.front(0.16, y) - 0.1], 0.065, b.trim)
      c.add(loft([[-0.03, 0.15, 0.15], [0.03, 0.15, 0.15]], { soft: 2, sides: 10 }).map((g) => g.rotateX(-Math.PI / 2).translate(-0.4, 3.75, h.front(-0.4, 3.75) - 0.1)), paint('#ffd84a'))
    })
    const legs = [-0.36, 0.36].map((x) => b.part([x, 2.75, 0.3], (c) => {
      // the knee is behind, or rather that is an ankle
      c.add(worm([[0, 0.1, 0], [0, -0.42, -0.1], [0, -0.9, 0.06]], [0.3, 0.24, 0.1], { sides: 9 }), downy).add(worm([[0, -0.85, 0.05], [0, -1.3, 0.22], [0, -2.62, -0.08]], [0.095, 0.11, 0.075], { sides: 7 }), bill)
      toes(c, [0, -2.72, -0.05], 0.62, 0.065, bill, 3, 0.6)
      c.sole([0, -2.68, -0.05], (c) => c.add(worm([[0, -2.66, -0.05], [0, -2.72, 0.32]], [0.06, 0.03], { sides: 6, steps: 2 }), bill))
      if (!b.young) c.add(loft([[-2.0, 0.13, 0.13, 0.06], [-1.8, 0.13, 0.13, 0.1]], { soft: 2, sides: 9 }), b.wear)
    }, b.ground))
    const wings = [-1, 1].map((k) => b.part([k * 0.74, 3.85, -0.05], (c) => {
      if (b.young) return void c.add(worm([[0, 0, 0], [k * 0.35, -0.3, 0.1], [k * 0.42, -0.62, 0.2]], [0.2, 0.2, 0.05], { sides: 8 }), downy)
      c.add(worm([[0, 0, 0], [k * 0.44, -0.5, 0.18], [k * 0.52, -1.0, -0.08]], [0.24, 0.25, 0.15], { sides: 9 }), b.skin)
      // feathers from the elbow down, and three of them are fingers
      for (const [i, l] of [1.35, 1.5, 1.42, 1.2].entries()) c.add(worm([[k * (0.5 + i * 0.02), -0.55 - i * 0.1, 0.16 - i * 0.03], [k * (0.62 - i * 0.02), -0.95 - i * 0.05, 0.42 + i * 0.09], [k * (0.5 - i * 0.04), -0.35 - l, 0.6 + i * 0.16]], [0.14, 0.19, 0.03], { sides: 6, steps: 6, flat: 0.45 }), i > 1 ? tip : b.skin)
      c.add(loft([[-1.08, 0.2, 0.2, -0.1, k * 0.52], [-0.9, 0.21, 0.21, -0.04, k * 0.52]], { soft: 2, sides: 11 }), b.trim)
      for (const t of [-0.1, 0.02, 0.14]) c.add(worm([[k * 0.52, -1.05, -0.12 + t], [k * 0.5, -1.35, -0.22 + t * 1.6], [k * 0.4, -1.5, -0.34 + t * 1.6]], [0.075, 0.075, 0.03], { sides: 6 }), b.skin)
    }))
    const neck = b.part([0, 4.05, -0.18], (c) => {
      const way: Corner[] = [[0, -0.35, 0.05], [0, 0.35 * long, -0.35], [0, 1.0 * long, 0.02], [0, 1.72 * long, -0.12]]
      c.add(worm(way, [0.42, 0.25, 0.2, 0.22], { sides: 12, steps: 14 }), downy)
      if (!b.young) { c.add(loft([[0.0, 0.42, 0.42, -0.14], [0.08, 0.5, 0.5, -0.16], [0.24, 0.4, 0.4, -0.2]], { soft: 2, sides: 16 }), b.trim).ink(hem([0.08, 0.51, 0.51, -0.16], { soft: 2 })) }
    })
    const head = b.part([0, 1.7 * long, -0.12], (c) => {
      const h = egg({ w: 0.46, h: 0.45, d: 0.52, y: 0.25, soft: 2.3, up: 2.2 })
      c.add(h.solid(20, 12), downy)
      const from = -0.4
      if (beak === 'spoon') c.add(worm([[0, 0.12, from], [0, 0.06, -1.0], [0, 0.0, -1.55], [0, -0.02, -1.75]], [0.17, 0.12, 0.3, 0.14], { sides: 10, steps: 10, flat: 0.45 }), bill)
      if (beak === 'needle') c.add(worm([[0, 0.12, from], [0, 0.1, -1.1], [0, -0.06, -1.95]], [0.17, 0.09, 0.015], { sides: 8 }), bill)
      if (beak === 'hook') c.add(worm([[0, 0.16, from], [0, 0.22, -0.85], [0, 0.08, -1.18], [0, -0.22, -1.16]], [0.22, 0.2, 0.15, 0.02], { sides: 9, steps: 10 }), bill)
      if (beak === 'nib') c.add(worm([[0, 0.14, from], [0, 0.12, -0.75], [0, 0.02, -1.05]], [0.24, 0.2, 0.02], { sides: 9 }), bill)
      eyes(c, h, 0.32, 0.36, 0.44, 0.48, { turn: 0.45, out: 0.08, lid: b.old ? 0.32 : 0.17, soft: 2.1, white: b.one(['#fffdf4', '#fff0b0'].map(paint)), pupil: [0.42, 0.46] }, { color: tip, thick: 0.09, up: 0.02 })
      // it smiles with the corner of its beak
      c.mouth([0, -0.02, h.front(0, -0.02) - 0.06], 0.62, b.one([0.06, -0.04]), { thick: 0.055, open: 0.2 })
      if (b.old) for (const k of [-1, 1]) c.add(worm([[k * 0.2, 0.0, -0.32], [k * 0.24, -0.4, -0.35], [k * 0.16, -0.75, -0.3]], [0.1, 0.09, 0.015], { sides: 6 }), pale(b.skin, 0.6))
    }, neck)
    if (b.young) head.scale.setScalar(1.45)
    const comb = b.part([0, 0.6, 0.02], (c) => {
      const many = b.young ? 3 : crest === 'brush' ? 7 : 5
      for (let i = 0; i < many; i++) {
        const t = many > 1 ? i / (many - 1) - 0.5 : 0
        const l = b.young ? 0.22 : crest === 'plume' ? 1.15 - Math.abs(t) * 0.5 : crest === 'fan' ? 0.85 : 0.5
        if (crest === 'fan' && !b.young) c.add(worm([[t * 0.2, 0, 0], [t * 0.75, l * 0.6, 0.12], [t * 1.35, l, 0.2]], [0.05, 0.05, 0.11], { sides: 6, steps: 5, flat: 0.5 }), i % 2 ? tip : b.wear)
        else c.add(worm([[t * 0.24, 0, t * 0.2], [t * 0.4, l * 0.5, 0.3], [t * 0.7, l * 0.62, crest === 'plume' ? 0.95 : 0.4]], [0.08, 0.09, 0.015], { sides: 6, steps: 5 }), i % 2 ? tip : downy)
      }
    }, head)
    b.spots.hand = b.young ? undefined : { on: wings[1], at: [0.4, -1.6, -0.32], wide: 0.24 }
    return (m) => {
      const q = mood(m)
      step(legs, m, { lift: 0.18 })
      bob(b, m, 0.04)
      wings.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(-Math.sin(m.phase + i * Math.PI) * 0.12 * m.going - m.say * Math.max(0, Math.sin(m.time * 4.4 + i * 2.4)) * 0.3 * -1, 0, k * (0.04 + q.up * 0.25 + q.mad * 0.3 + m.say * 0.08)) })
      // the head stays where it was, and then it follows
      const k = (m.phase / Math.PI) % 1
      neck.rotation.set((k < 0.7 ? 0.14 - k * 0.4 : -0.14 + (k - 0.7) * 0.93) * m.going + q.shut * 0.18 - q.up * 0.1, 0, Math.sin(m.time * 0.6) * 0.03)
      head.rotation.set(q.mad * -0.12 + m.say * Math.sin(m.time * 7) * 0.05, Math.sin(Math.floor(m.time * 0.7) * 2.4) * 0.35 * (1 - m.going) * (1 - m.say), Math.sin(Math.floor(m.time * 0.45) * 1.7) * 0.12)
      comb.rotation.x = 0.75 - q.up * 1.9 - q.mad * 1.1 - Math.max(0, q.joy - 0.4) * 0.4 + q.low * 0.4 - m.say * 0.1 + Math.sin(m.time * 1.3) * 0.03
    }
  },
}
