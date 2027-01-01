import { type Corner, deep, egg, hem, loft, pale, paint, slab, type Species, step, worm } from '@/scene/people/species/kit'
import { arms, bob, dot, eyes, mood, toes } from './kin'

/** Low, warm by noon, and with a collar that opens when somebody says it is early. */
export const lizard: Species = {
  name: 'Scorian', high: 5.9, wide: 1.7, skins: ['#c9a05a', '#6a8a5a', '#8a92a0', '#b8604a', '#5a9a9a', '#d9b88a'],
  cloths: ['#e8d8b0', '#b8472f', '#2f6a7a', '#e0962c', '#5a3a4a'], things: ['mug', 'umbrella', 'paper', 'cane', 'bag'],
  make(b) {
    const inside = b.one(['#ff8a4a', '#ffd05c', '#e85a7a', '#5ac8c0'].map(paint))
    const mark = b.one([deep(b.skin, 0.6), pale(b.skin, 0.5), inside])
    const back = b.one(['smooth', 'ridge', 'spines'])
    const pattern = b.one(['bars', 'spots', 'plain'])
    const short = b.roll() < 0.18
    const belly = pale(b.skin, 0.55)
    b.part([0, 0, 0], (c) => {
      const way: Corner[] = [[0, 1.7, 0.2], [0, 2.5, 0.05], [0, 3.4, -0.02], [0, 4.1, -0.2]]
      const fat = b.old ? 1.12 : 1
      c.add(worm(way, [0.66 * fat, 0.86 * fat, 0.62, 0.36], { sides: 16, steps: 12 }), b.skin)
      c.add(egg({ w: 0.6 * fat, h: 0.95, d: 0.5, y: 2.5, z: -0.42 * fat, soft: 2.3 }).solid(16, 10), belly)
      const tail: Corner[] = short ? [[0, 1.6, 0.5], [0, 0.95, 1.2], [0.05, 0.75, 1.6]] : [[0, 1.6, 0.5], [0, 0.72, 1.4], [0.35, 0.3, 2.4], [0.95, 0.42, 3.2]]
      c.add(worm(tail, short ? [0.5, 0.36, 0.16] : [0.5, 0.33, 0.18, 0.03], { sides: 10, steps: 14 }), b.skin)
      if (short) c.add(loft([[-0.06, 0.2, 0.2], [0.1, 0.2, 0.2]], { soft: 2, sides: 10 }).map((g) => g.rotateX(1.2).translate(0.04, 0.8, 1.5)), paint('#fffdf4'))
      if (back !== 'smooth') for (let i = 0; i < 7; i++) { const t = i / 6; const [y, z] = [3.8 - t * 2.1, 0.42 + Math.sin(t * 2.6) * 0.48]; const r = back === 'ridge' ? 0.2 : 0.13; c.add(worm([[0, y, z - 0.1], [0, y + 0.12, z + (back === 'ridge' ? 0.22 : 0.42)]], [r, 0.02], { sides: 6, steps: 2, flat: 0.5 }), mark) }
      if (pattern === 'bars') for (const y of [2.05, 2.45, 2.85]) c.add(worm(Array.from({ length: 9 }, (_, i): Corner => { const a = 1.35 + (i / 8) * 3.6; const r = 0.86 - Math.abs(y - 2.5) * 0.18; return [Math.sin(a) * r * fat, y, -Math.cos(a) * r * fat + 0.06] }), [0.02, 0.09, 0.1, 0.09, 0.02], { sides: 5, steps: 12, flat: 0.6 }), mark)
      if (pattern === 'spots') for (let i = 0; i < 10; i++) { const a = 1.5 + ((i * 0.618) % 1) * 3.3; const y = 1.9 + ((i * 0.37) % 1) * 1.3; c.add(egg({ w: 0.12, h: 0.13, d: 0.12 }).solid(7, 5).map((g) => g.translate(Math.sin(a) * 0.76, y, -Math.cos(a) * 0.76 + 0.05)), mark) }
      if (b.young) return
      // a blanket is a coat for whoever means to lie down again
      const wrap = [[1.5, 0.92 * fat, 0.9 * fat, 0.12], [1.57, 0.94 * fat, 0.92 * fat, 0.12], [2.3, 0.94 * fat, 0.93 * fat, 0.02], [2.95, 0.84, 0.82, 0]] as [number, number, number, number][]
      c.add(loft(wrap, { soft: 2.2, gap: 0.42, thick: 0.06, sides: 22 }), b.wear).ink(hem(wrap[1], { soft: 2.2, gap: 0.42 }))
      for (const y of [1.72, 2.5]) c.add(loft([[y, 0.96 * fat, 0.945 * fat, y < 2 ? 0.1 : 0.02], [y + 0.14, 0.96 * fat, 0.95 * fat, y < 2 ? 0.09 : 0.02]], { soft: 2.2, gap: 0.42, thick: 0.03, sides: 22 }), b.trim)
      c.add(worm([[-0.62, 3.0, -0.5], [0, 2.86, -0.78], [0.6, 3.0, -0.5]], [0.05, 0.05], { sides: 6 }), b.trim).add(egg({ w: 0.2, h: 0.17, d: 0.14, y: 2.72, z: -0.88, soft: 2.8 }).solid(9, 7), paint('#8a7a72'))
    })
    const legs = [-1, 1].map((k) => b.part([k * 0.5, 1.6, 0.1], (c) => { c.add(worm([[0, 0, 0], [k * 0.3, -0.55, -0.32], [k * 0.22, -1.42, 0.02]], [0.36, 0.28, 0.15], { sides: 9 }), b.skin); toes(c, [k * 0.22, -1.56, 0.0], 0.56, 0.1, b.skin, 3, 0.4) }, b.ground))
    const both = [-1, 1].map((k) => b.part([k * 0.6, 3.25, -0.08], (c) => { c.arm([[0, 0, 0], [k * 0.5, -0.45, 0.06], [k * 0.62, -0.92, -0.16], [k * 0.52, -1.18, -0.46]], 0.17, b.skin, { side: k, size: 0.76, cuff: b.skin }) }))
    const neck = b.part([0, 3.95, -0.2], (c) => {
      const h = egg({ w: 0.62, h: 0.5, d: 0.62, y: 0.5, z: -0.05, soft: 2.4, up: 2.3 })
      c.add(h.solid(20, 12), b.skin)
      const snout = egg({ w: 0.46, h: 0.3, d: 0.62, y: 0.3, z: -0.55, soft: 2.5, up: 2.3 })
      c.add(snout.solid(18, 10), b.skin)
      for (const k of [-1, 1]) dot(c, [k * 0.14, 0.42, snout.front(k * 0.14, 0.42) - 0.02], 0.035)
      eyes(c, h, 0.4, 0.72, 0.46, 0.46, { turn: 0.45, out: 0.12, lid: b.old ? 0.36 : 0.2, soft: 2.2, white: paint('#fff0b8'), pupil: [0.24, 0.72] }, { color: deep(b.skin, 0.5), thick: 0.13, up: -0.02 })
      c.mouth([0, 0.2, snout.front(0, 0.2) - 0.05], 0.72, b.one([0.05, -0.06, 0.1]), { thick: 0.06, open: 0.28 })
      if (back === 'spines') for (const k of [-1, 1]) for (const [x, y] of [[0.2, 1.0], [0.44, 0.92]]) c.add(worm([[k * x, y - 0.1, 0.05], [k * x * 1.25, y + 0.2, 0.32]], [0.1, 0.02], { sides: 6, steps: 2 }), mark)
      if (back === 'ridge') c.add(worm([[0, 0.92, -0.35], [0, 1.2, 0.05], [0, 0.95, 0.5]], [0.05, 0.13, 0.05], { sides: 7 }), mark)
    })
    if (b.young) neck.scale.setScalar(1.28)
    /** The collar, in two halves like an umbrella. */
    const frill = [-1, 1].map((k) => b.part([k * 0.24, 0.42, 0.16], (c) => {
      const n = 6
      const at = (t: number, l: number): [number, number] => { const a = -1.0 + t * 2.15; return [Math.cos(a) * l * k, Math.sin(a) * l] }
      // skin between six ribs, painted by an aunt
      const edge = Array.from({ length: n * 4 - 3 }, (_, i) => { const t = i / (n * 4 - 4); return at(t, 1.2 - 0.13 * Math.abs(Math.sin(t * (n - 1) * Math.PI)) - Math.abs(t - 0.5) * 0.2) })
      const side = (p: [number, number][]) => (k > 0 ? p : p.toReversed())
      c.add(slab(side([[0, 0], ...edge]), 0, 0.07), b.skin).add(slab(side([[0, 0], ...edge.map(([x, y]): [number, number] => [x * 0.84, y * 0.84])]), -0.03, 0.04), inside)
      for (const l of [0.5]) c.add(slab(side([...edge.map(([x, y]): [number, number] => [x * (l + 0.13), y * (l + 0.13)]), ...edge.map(([x, y]): [number, number] => [x * l, y * l]).toReversed()]), -0.045, 0.03), pale(inside, 0.55))
      for (let i = 0; i < n; i++) { const [[x0, y0], [x1, y1]] = [at(i / (n - 1), 0.1), at(i / (n - 1), 1.24 - Math.abs(i / (n - 1) - 0.5) * 0.2)]; c.add(worm([[x0, y0, 0], [x1, y1, 0]], [0.055, 0.02], { sides: 6, steps: 1 }), deep(b.skin, 0.6)) }
      c.ink([...edge].map(([x, y]): Corner => [x, y, -0.01]))
    }, neck))
    b.spots.hand = { on: both[1], at: [0.52, -1.55, -0.56], wide: 0.25 }
    let open = 0
    return (m) => {
      const q = mood(m)
      step(legs, m)
      arms(both, m)
      bob(b, m, 0.06)
      const to = Math.min(1, q.mad * 1.5 + Math.max(0, q.up - 0.16) * 2.4)
      open += (to - open) * Math.min(1, m.seconds * 9)
      // lies along the neck, until it doesn't
      frill.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(0, k * -(1.12 - open * 1.02 + Math.sin(m.time * 1.4) * 0.03), 0); o.scale.setScalar(0.66 + open * 0.42) })
      neck.rotation.set(q.shut * 0.2 - q.up * 0.12 + m.say * Math.sin(m.time * 4.6) * 0.04, Math.sin(m.time * 0.4) * 0.2, Math.sin(Math.floor(m.time * 0.5) * 2.1) * 0.08)
    }
  },
}
