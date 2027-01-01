import type * as T from 'three'
import { type Corner, deep, egg, loft, paint, type Species, WHITE, worm, step } from '@/scene/people/species/kit'
import { arms, dot, eyes, mood } from './kin'

/** Bark, two good branches, and a season of its own. The bird is an apprentice. */
export const grove: Species = {
  name: 'Hollinar', high: 7.8, wide: 1.9, skins: ['#8a6a4a', '#b0a898', '#6a5a4a', '#a8785a', '#7a7a5a'],
  cloths: ['#3a5a7a', '#a8432f', '#e0b04a', '#6a4a7a'], things: ['cane', 'lamp', 'book', 'bag', 'watch'],
  make(b) {
    const season = b.young ? 'sprout' : b.old && b.roll() < 0.6 ? 'bare' : b.one(['blossom', 'leaf', 'leaf', 'gold', 'bare'])
    const leaves: Record<string, T.Color[]> = { sprout: ['#8fd66a', '#a8e07a'].map(paint), blossom: ['#ffb0c8', '#ffd0dc', '#ff94b4'].map(paint), leaf: b.one([['#5a9a4a', '#78b04f', '#48803f'], ['#4a8a6a', '#6aa880', '#3a7055']]).map(paint), gold: ['#e0902c', '#f0b84a', '#c9542f'].map(paint), bare: [deep(b.skin, 0.8)] }
    const tint = leaves[season]
    const wide = b.young ? 0.62 : b.some(0.88, 1.12) * (b.old ? 1.12 : 1)
    const [bark, groove] = [b.skin, deep(b.skin, 0.62)]
    const trunk = egg({ w: 0.78 * wide, h: 1.95, d: 0.7 * wide, y: 3.2, soft: 2.6, up: 3.2, jaw: (s) => 1 + 0.16 * Math.max(0, -s) ** 2 + 0.05 * Math.sin(s * 7), bend: (s) => [0.1 * Math.sin(s * 2.2), 0.06 * s * s] })
    b.part([0, 0, 0], (c) => {
      c.add(trunk.solid(20, 18), bark)
      const slim = (a: number, y0: number, y1: number) => c.add(worm([trunk.at(a, y0, -0.02), trunk.at(a + 0.1, (y0 + y1) / 2, 0.03), trunk.at(a - 0.04, y1, -0.02)], [0.02, 0.085, 0.02], { sides: 5, steps: 5, flat: 0.7 }), groove)
      for (const [a, y0, y1] of [[1.2, 4.6, 3.1], [1.7, 3.9, 2.0], [2.4, 4.7, 2.9], [3.0, 3.6, 1.9], [3.7, 4.6, 3.0], [4.4, 3.8, 2.1], [5.0, 4.6, 3.3], [0.75, 2.9, 1.8], [-0.7, 2.8, 1.9]]) slim(a, y0, y1)
      if (b.young) return
      // moss on the side that sits against the wall, and a scarf from last winter
      for (const [a, y, r] of [[2.0, 3.4, 0.3], [2.4, 2.9, 0.24], [1.8, 2.5, 0.26]]) c.add(egg({ w: r, h: r, d: r }).solid(8, 6).map((g) => g.translate(...trunk.at(a, y, -r * 0.62))), paint('#7a9a4a'))
      const scarf = (y: number, a: number) => trunk.at(a, y + 0.06 * Math.sin(a * 2 + 1), 0.05)
      c.add(worm(Array.from({ length: 21 }, (_, i) => scarf(3.5, (i / 20) * Math.PI * 2)), [0.17, 0.17], { sides: 8, steps: 30 }), b.wear).add(worm([trunk.at(-0.5, 3.45, 0.1), trunk.at(-0.55, 2.9, 0.12), trunk.at(-0.5, 2.3, 0.1)], [0.13, 0.17, 0.19], { sides: 7, flat: 0.45 }), b.wear)
      for (const y of [2.75, 2.5]) c.add(loft([[y, 0.21, 0.1], [y + 0.1, 0.21, 0.1]], { soft: 2.2, sides: 10 }).map((g) => { const p = trunk.at(-0.53, y, 0.12); return g.translate(p[0], 0, p[2]) }), b.trim)
    })
    const crown = b.part([0, 4.75, 0.05], (c) => {
      const branch = (x: number, y: number, z: number, r: number) => c.add(worm([[x * 0.18, -0.1, z * 0.2], [x * 0.55, y * 0.45, z * 0.5], [x, y, z]], [r, r * 0.75, r * 0.28], { sides: 7, steps: 7 }), bark)
      if (b.young) { for (const [x, y, z] of [[-0.55, 0.85, 0], [0.5, 1.05, 0.1], [0.05, 1.3, -0.1]]) { branch(x * 0.6, y * 0.7, z, 0.1); c.put({ x: x * 0.7, y: y * 0.85, z, turn: [0, 0, -x * 0.9] }, () => c.add(egg({ w: 0.24, h: 0.42, d: 0.07, y: 0.3 }).solid(10, 7), tint[x > 0 ? 1 : 0])) } return }
      const tips: Corner[] = [[-1.0, 1.0, 0.1], [0.95, 1.2, 0], [-0.35, 1.65, 0.35], [0.4, 1.55, -0.35], [0.1, 1.1, 0.8]]
      for (const t of tips) branch(...t, 0.2)
      if (season === 'bare') return void ([[-1.0, 1.0, 0.1, -1.45, 1.35], [-1.0, 1.0, 0.1, -0.95, 1.6], [0.95, 1.2, 0, 1.35, 1.7], [0.95, 1.2, 0, 1.5, 1.2], [-0.35, 1.65, 0.35, -0.5, 2.2], [0.4, 1.55, -0.35, 0.5, 2.15]] as number[][]).forEach(([x, y, z, x2, y2]) => c.add(worm([[x * 0.8, y * 0.8, z * 0.8], [x2, y2, z]], [0.08, 0.015], { sides: 5, steps: 2 }), bark))
      tips.forEach(([x, y, z], i) => { const r = 0.62 + (i % 3) * 0.1; c.add(egg({ w: r, h: r * 0.78, d: r * 0.9, soft: 2.1, up: 2.1 }).solid(13, 9).map((g) => g.translate(x, y + 0.1, z)), tint[i % tint.length]) })
      for (let i = 0; i < 14; i++) { const [x, y, z] = tips[i % 5]; const [a, u] = [i * 2.4, ((i * 0.37) % 1) * 1.6 - 0.6]; const s = 0.64; c.put({ x: x + Math.sin(a) * s * Math.cos(u), y: y + 0.12 + Math.sin(u) * s * 0.8, z: z - Math.cos(a) * s * Math.cos(u), turn: [0, -a, 0] }, () => c.add(egg({ w: 0.15, h: 0.15, d: 0.08 }).solid(7, 5), tint[(i + 1) % tint.length])) }
      if (season === 'leaf') for (const [x, y, z] of [[-0.8, 0.55, -0.45], [0.75, 0.75, -0.6]]) c.add(egg({ w: 0.15, h: 0.16, d: 0.15, y }).solid(9, 7).map((g) => g.translate(x, 0, z)), paint('#d5402f'))
    })
    const face = b.part([0, 4.3, 0], (c) => {
      // where a branch was once, there is a face now
      const h = { front: (x: number, y: number) => trunk.front(x, y + 4.3) } as typeof trunk
      eyes(c, h, 0.31 * Math.min(1, wide + 0.12), 0.2, b.young ? 0.4 : 0.44, 0.44, { turn: 0.25, out: 0.09, lid: b.old ? 0.32 : 0.2, soft: 2.4 }, { color: b.young ? groove : season === 'bare' ? WHITE : deep(tint[0], 0.8), thick: 0.16, up: 0.03 })
      c.add(worm([[0.02, 0.08, h.front(0, 0.08) + 0.04], [0.03, -0.1, h.front(0, -0.1) - 0.24], [0.08, -0.2, h.front(0, -0.2) - 0.36]], [0.13, 0.11, 0.07], { sides: 7, steps: 5 }), bark)
      if (!b.young) c.add(egg({ w: 0.11, h: 0.08, d: 0.03, y: 0.02 }).solid(7, 5).map((g) => g.translate(0.14, -0.1, h.front(0, -0.2) - 0.44)), leaves.leaf[0])
      c.mouth([0, -0.42, h.front(0, -0.42) - 0.05], 0.5, b.one([-0.05, 0.05]), { thick: 0.07, open: 0.34 })
      if (b.old) for (const [x, l] of [[-0.24, 0.55], [-0.08, 0.8], [0.1, 0.85], [0.26, 0.5]]) c.add(worm([[x, -0.62, h.front(x, -0.62) + 0.02], [x * 1.1, -0.62 - l * 0.5, h.front(x, -0.7) - 0.14], [x, -0.62 - l, h.front(x, -0.7) - 0.08]], [0.12, 0.13, 0.02], { sides: 6 }), paint('#a8b890'))
    })
    const legs = [-1, 1].map((k) => b.part([k * 0.36 * wide, 1.75, 0], (c) => { c.add(worm([[0, 0, 0], [k * 0.12, -0.75, -0.1], [k * 0.06, -1.55, 0]], [0.36 * wide, 0.27 * wide, 0.24], { sides: 9 }), bark); c.sole([k * 0.06, -1.5, 0], (c) => { for (const a of [-0.9, -0.1, 0.7, 2.6]) c.add(worm([[k * 0.06, -1.45, 0], [k * 0.06 + Math.sin(a) * 0.36, -1.64, -Math.cos(a) * 0.36], [k * 0.06 + Math.sin(a) * 0.72, -1.71, -Math.cos(a) * 0.72]], [0.17, 0.12, 0.03], { sides: 6, steps: 4 }), bark) }) }, b.ground))
    const both = [-1, 1].map((k) => b.part([k * 0.7 * wide, 3.75, 0], (c) => {
      c.add(worm([[0, 0, 0], [k * 0.62, -0.32, 0.05], [k * 0.82, -1.15, -0.1], [k * 0.7, -1.85, -0.4]], [0.2, 0.17, 0.14, 0.12], { sides: 8, steps: 11 }), bark)
      for (const [x, z, y] of [[-0.12, -0.2, -0.42], [0.02, -0.12, -0.52], [0.14, 0.02, -0.46], [-0.2, -0.02, -0.26]]) c.add(worm([[k * 0.7, -1.8, -0.38], [k * (0.7 + x * 0.8), -1.85 + y * 0.5, -0.38 + z], [k * (0.68 + x), -1.85 + y, -0.42 + z * 1.4]], [0.085, 0.06, 0.02], { sides: 6, steps: 4 }), bark)
      if (season !== 'bare') for (const [x, y] of [[0.72, -0.4], [0.95, -0.9]]) c.add(egg({ w: 0.2, h: 0.15, d: 0.12, y }).solid(8, 6).map((g) => g.translate(k * x, 0, 0.05)), tint[0])
    }))
    const perch = season === 'bare' ? 1.18 : 1.95
    const bird = b.young ? null : b.part([season === 'bare' ? 0.98 : 0.95, perch, season === 'bare' ? 0 : -0.05], (c) => { const p = b.one(['#e8485c', '#4b8fe0', '#ffc83a'].map(paint)); c.add(egg({ w: 0.17, h: 0.19, d: 0.23, y: 0.1 }).solid(11, 8), p).add(egg({ w: 0.14, h: 0.13, d: 0.14, y: 0.34, z: -0.1 }).solid(10, 7), p).add(worm([[0, 0.33, -0.2], [0, 0.31, -0.36]], [0.05, 0.01], { sides: 5, steps: 1 }), paint('#ffb03a')).add(worm([[0, 0.1, 0.18], [0, 0.2, 0.48]], [0.08, 0.05], { sides: 5, steps: 1, flat: 0.4 }), deep(p, 0.7)); for (const k of [-1, 1]) dot(c, [k * 0.06, 0.37, -0.235], 0.03) }, crown)
    b.spots.hand = { on: both[1], at: [0.7, -2.15, -0.5], wide: 0.26 }
    return (m) => {
      const q = mood(m)
      step(legs, m)
      b.body.position.y = m.ride
      b.body.rotation.z = -m.lean * 0.05
      arms(both, m, { swing: 0.3, out: q.up * 0.15 })
      // wind, or an opinion
      crown.rotation.set(Math.sin(m.time * 0.9) * 0.025 - q.mad * 0.06 + q.shut * 0.12, m.say * Math.sin(m.time * 3) * 0.05, Math.sin(m.time * 0.7) * 0.035 + Math.sin(m.phase - 0.6) * 0.05 * m.going)
      const s = 1 + q.up * 0.14 - q.low * 0.12 - q.shut * 0.12
      crown.scale.set(1 + (s - 1) * 0.6, s, 1 + (s - 1) * 0.6)
      if (face) face.position.y = 4.3
      if (bird) { const hop = Math.max(0, Math.sin(m.time * 0.8) * 8 - 7); bird.position.y = perch + Math.abs(Math.sin(m.time * 9)) * 0.12 * hop; bird.rotation.y = Math.sin(Math.floor(m.time * 1.1) * 2.3) * 1.1 }
    }
  },
}
