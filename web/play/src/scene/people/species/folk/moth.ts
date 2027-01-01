import { type Corner, deep, egg, hem, INK, loft, type Lump, pale, paint, type Ring, slab, type Species, step, worm } from '@/scene/people/species/kit'
import { arms, bob, eyes, facets, feelers, mood } from './kin'

/** Wings worn like a good coat, a collar of their own fur, and eyes for the dark. */
export const moth: Species = {
  name: 'Vespertine', high: 5.5, wide: 1.7, skins: ['#c9a888', '#e8d9bc', '#8a7a9a', '#b8785a', '#6a7a8a', '#d8a0a8'],
  cloths: ['#3a4660', '#7a3a4a', '#4f7a5a', '#4a3a5a', '#a8742f'], things: ['lamp', 'lamp', 'umbrella', 'book', 'bag'],
  make(b) {
    const fur = b.one([pale(b.skin, 0.65), pale(b.skin, 0.35), deep(b.skin, 0.55)])
    const wing = b.one([deep(b.skin, 0.82), deep(b.skin, 0.58), pale(b.skin, 0.15)])
    const mark = b.one(['#ffb84a', '#fff3d6', '#c0432f', '#7ac8d8', '#2f2438'].map(paint))
    const pattern = b.one(['eyes', 'bands', 'bark'])
    const him = b.roll() < 0.5
    b.part([0, 0, 0], (c) => {
      c.add(egg({ w: 0.66, h: 1.3, d: 0.58, y: 2.45, z: 0.08, soft: 2.3, up: 2.3 }).solid(20, 12), b.skin)
      const coat: Ring[] = [[1.1, 0.74, 0.64, 0.05], [1.17, 0.76, 0.66, 0.05], [2.2, 0.72, 0.63, 0.06], [3.1, 0.64, 0.56, 0.05], [3.7, 0.4, 0.38, 0]]
      if (!b.young) {
        c.add(loft(coat, { soft: 2.4, sides: 20, open: true }), b.wear).ink(hem(coat[1], { soft: 2.4 }), [[0.05, 3.4, -0.5], [0.07, 2.4, -0.58], [0.08, 1.17, -0.62]])
        const belt: Ring[] = [[2.0, 0.76, 0.67, 0.06], [2.06, 0.79, 0.7, 0.06], [2.2, 0.78, 0.69, 0.06], [2.26, 0.75, 0.66, 0.06]]
        c.add(loft(belt, { soft: 2.4, sides: 20 }), b.trim)
        for (const y of [3.0, 2.6]) for (const x of [-0.16, 0.22]) c.add(egg({ w: 0.06, h: 0.06, d: 0.04, y, z: -0.55 }).solid(8, 6).map((g) => g.translate(x, 0, 0)), b.trim)
      }
      // the collar is grown, and combed on holidays
      const n = 13
      for (const [y, r, long, size] of [[3.52, 0.34, 0.66, 0.23], [3.86, 0.28, 0.48, 0.21]]) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + y; const [s, t] = [Math.sin(a), -Math.cos(a)]; const l = long * (0.86 + ((i * 7) % 5) * 0.07); c.add(worm([[s * r, y + 0.1, t * r], [s * (r + l * 0.6), y + 0.1, t * (r + l * 0.5)], [s * (r + l), y - 0.34, t * (r + l * 0.82)]], [size, size, 0.02], { sides: 6, steps: 5 }), i % 4 === 1 ? deep(fur, 0.9) : fur) }
    })
    /** One wing from its shoulder down, seen from behind: x is away from the back. */
    const draw = (c: Lump, k: number) => {
      const torn = b.old ? 0.14 : 0
      const shape: [number, number][] = [[-0.05, 0.1], [0.6, 0.22], [1.12, -0.2], [1.34, -1.2], [1.18, -2.15], [0.98 - torn, -2.3 + torn], [0.86, -2.78], [0.5 - torn, -2.62 + torn], [0.34, -3.0], [0.05, -2.7]]
      const p = (all: [number, number][]) => { const q = all.map(([x, y]): [number, number] => [x * k, y]); return k > 0 ? q.toReversed() : q }
      const disc = (x: number, y: number, r: number, h: number, color: T, off: number) => c.add(loft([[-off, r, h], [0.08 + off, r, h]], { soft: 2, sides: 14 }).map((g) => g.rotateX(-Math.PI / 2).translate(x * k, y, 0.08)), color)
      c.add(slab(p(shape), 0, 0.08), wing)
      c.ink(...[-0.01, 0.09].map((z) => [...shape, shape[0]].map(([x, y]): Corner => [x * k, y, z])))
      if (pattern === 'eyes') { disc(0.76, -0.95, 0.34, 0.4, INK, 0.015); disc(0.76, -0.95, 0.26, 0.31, mark, 0.03); disc(0.79, -0.93, 0.12, 0.15, INK, 0.045); disc(0.52, -2.15, 0.2, 0.24, mark, 0.015); disc(0.52, -2.15, 0.09, 0.11, INK, 0.03) }
      if (pattern === 'bands') for (const [y, h] of [[-0.55, 0.16], [-1.15, 0.26], [-1.9, 0.16]]) c.add(slab(p([[0.0, y + 0.1], [0.6, y], [1.2, y + 0.12], [1.26, y + 0.12 - h], [0.62, y - h - 0.04], [0.02, y + 0.1 - h]]), -0.02, 0.12), mark)
      if (pattern === 'bark') for (const [x, y, l] of [[0.3, -0.4, 1.0], [0.62, -0.25, 1.5], [0.92, -0.6, 1.1], [0.42, -1.7, 0.8], [0.78, -1.9, 0.6]]) c.add(slab(p([[x, y], [x + 0.07, y - l * 0.4], [x + 0.02, y - l], [x - 0.06, y - l * 0.5]]), -0.02, 0.12), mark)
    }
    type T = Parameters<Lump['add']>[1]
    const wings = b.young ? [] : [-1, 1].map((k) => b.part([k * 0.3, 3.55, 0.42], (c) => c.put({ turn: [0.08, k * 0.35, 0] }, () => draw(c, k))))
    if (b.young) b.part([0, 3.2, 0.5], (c) => { for (const k of [-1, 1]) c.put({ turn: [0.2, k * 0.4, k * 0.2] }, () => { const s: [number, number][] = [[0, 0], [k * 0.5, 0.1], [k * 0.55, -0.4], [k * 0.15, -0.5]]; c.add(slab(k > 0 ? s.toReversed() : s, 0, 0.08), wing) }) })
    const legs = [-0.3, 0.3].map((x) => b.part([x, 1.35, 0], (c) => { c.add(worm([[0, 0, 0], [x * 0.5, -0.6, -0.1], [x * 0.2, -1.2, 0]], [0.2, 0.16, 0.12], { sides: 8 }), deep(b.skin, 0.7)); c.shoe([x * 0.2, -1.0, 0], 0.86, deep(b.wear, 0.6)) }, b.ground))
    const high = [-1, 1].map((k) => b.part([k * 0.6, 3.25, -0.08], (c) => { c.arm([[0, 0, 0], [k * 0.46, -0.52, -0.02], [k * 0.56, -1.0, -0.22], [k * 0.52, -1.3, -0.46]], 0.15, b.young ? b.skin : b.wear, { side: k, size: 0.62, hand: deep(b.skin, 0.7), cuff: b.young ? b.skin : fur }) }))
    const low = [-1, 1].map((k) => b.part([k * 0.62, 2.45, -0.3], (c) => { c.arm([[0, 0, 0], [k * 0.3, -0.26, -0.24], [k * 0.12, -0.3, -0.5], [k * -0.2, -0.22, -0.58]], 0.09, deep(b.skin, 0.7), { side: k, size: 0.44, cuff: deep(b.skin, 0.7) }) }))
    const head = b.part([0, 4.0, -0.18], (c) => {
      const h = egg({ w: 0.7, h: 0.62, d: 0.58, y: 0.5, soft: 2.3, up: 2.2, jaw: (s) => 1 - 0.14 * Math.max(0, -s) })
      c.add(h.solid(22, 12), b.skin)
      const cap = (a: number) => 0.86 - 0.5 * Math.max(0, -Math.cos(a)) + 0.05 * Math.sin(a * 8)
      c.add(h.shell({ low: cap, off: 0.09, sides: 30, rows: 5 }), fur).ink(h.edge(cap, 0.1, 40))
      for (const [x, up] of [[-0.14, 0.3], [0.02, 0.42], [0.16, 0.26]]) c.add(worm([[x, 1.05, -0.2], [x * 1.4, 1.1 + up * 0.7, -0.26], [x * 2.4, 1.1 + up, -0.12]], [0.13, 0.11, 0.015], { sides: 6 }), fur)
      eyes(c, h, 0.32, 0.5, 0.56, 0.64, { turn: 0.42, out: 0.09, white: paint('#fff0b8'), lid: 0.18, pupil: [0.62, 0.62], soft: 2.1, skin: deep(b.skin, 0.8) }, { color: deep(fur, 0.45), thick: 0.09, up: 0.02 })
      facets(c, h, 0.32, 0.5, 0.56, 0.64, 0.42, 0.105)
      c.mouth([0, 0.08, h.front(0, 0.08) - 0.04], 0.32, b.one([-0.05, 0.05]), { thick: 0.055, open: 0.4 })
    })
    if (b.young) head.scale.setScalar(1.22)
    const horns = [-1, 1].map((k) => b.part([k * 0.24, 1.0, -0.3], (c) => {
      if (!him) return void c.add(worm([[0, 0, 0], [k * 0.3, 0.55, -0.1], [k * 0.75, 0.8, 0.05], [k * 1.0, 0.66, 0.1]], [0.055, 0.045, 0.035, 0.05], { sides: 6 }), INK)
      // like two combs that somebody lost
      const leaf: [number, number][] = [[0, 0], [0.32, 0.22], [0.66, 0.55], [0.92, 1.0], [0.62, 0.96], [0.28, 0.72], [0.02, 0.36]]
      const p = leaf.map(([x, y]): [number, number] => [x * k, y])
      c.add(slab(k > 0 ? p : p.toReversed(), -0.04, 0.08), deep(b.skin, 0.62)).ink([[0, 0, -0.05], [k * 0.42, 0.48, -0.05], [k * 0.9, 0.98, -0.05]], ...[0.25, 0.45, 0.65].flatMap((t): Corner[][] => [[[k * t * 0.92, t * 1.0, -0.05], [k * (t + 0.18), t * 0.95 - 0.08, -0.05]], [[k * t * 0.92, t * 1.0, -0.05], [k * (t - 0.12), t + 0.22, -0.05]]]))
    }, head))
    b.spots.hand = { on: high[1], at: [0.52, -1.62, -0.56], wide: 0.24 }
    return (m) => {
      const q = mood(m)
      step(legs, m)
      arms(high, m)
      arms(low, m, { swing: 0.08 })
      bob(b, m, 0.04)
      head.rotation.set(q.shut * 0.2 - q.up * 0.12, Math.sin(m.time * 0.7) * 0.18, Math.sin(m.time * 0.8) * 0.05 + m.say * Math.sin(m.time * 5) * 0.05)
      // a start goes through the whole coat
      const open = 0.06 + Math.max(0, q.up - 0.1) * 1.3 + Math.max(0, q.joy - 0.4) * 0.3 + q.mad * 0.3 + m.going * 0.1 + Math.sin(m.time * 1.5) * 0.025 + Math.max(0, Math.sin(m.time * 0.45) * 12 - 11) * Math.sin(m.time * 26) * 0.14
      wings.forEach((o, i) => o.rotation.set(m.going * 0.12, (i ? -1 : 1) * open * 0.35, (i ? 1 : -1) * open * 0.7))
      feelers(horns, m)
    }
  },
}
