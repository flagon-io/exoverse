import { block, type Corner, deep, egg, hem, loft, pale, paint, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, teeth, upon } from '@/scene/people/species/figure'

/** Lives forever, which is a long time at a counter. The ears were proud once, and have come down with the years. */
export const elf: Species = {
  name: 'Aevari', high: 7.2, wide: 1.5, skins: ['#c9c2dc', '#bfc4dc', '#d6c6d8', '#b4b4cc'],
  cloths: ['#5f7350', '#6d7c4c', '#4f6a58'], things: ['mug', 'paper', 'case', 'book', 'mug'],
  make(b) {
    const chief = b.kind === 'chief'
    const [droop, long] = [b.young ? -0.35 : b.old ? 1.15 : b.some(0.3, 0.8), b.young ? 0.8 : b.old ? 1.35 : b.some(0.95, 1.2)]
    const hair = b.old ? paint('#f1efe8') : b.one(['#d8d2b8', '#a7a3a0', '#e6dcc0', '#7f7468'].map(paint))
    const gold = paint('#d9b24a')
    const f = figure(b, { hip: b.young ? 2.5 : 3.25, trunk: b.young ? 1.4 : 1.75, shoulders: chief ? 0.42 : b.some(0.31, 0.37), hips: 0.31, depth: 0.23, stoop: b.young ? 0.2 : b.old ? 1.5 : b.some(0.7, 1.1), neck: 0.62, arm: 1.1, thick: 0.82, hand: 0.95 })
    f.trunk((c) => {
      f.shirt(c, paint('#e9e4d4'), { low: 0.0, off: 0.02 })
      f.collar(c, paint('#e9e4d4'), { off: 0.035 })
      f.tie(c, b.one(['#8a5a3c', '#7a3a4a', '#3a4a6a'].map(paint)), { low: 0.42, off: 0.035, broad: 0.8 })
      // a cardigan that was issued, one size for everybody
      f.gown(c, b.wear, { to: f.at(-0.52), flare: 0.16, off: 0.065, gap: 0.42 })
      for (const s of [-1, 1]) { const z = f.front(f.at(-0.2), 0.1); c.add(block(0.2, 0.24, 0.08, [s * 0.22, f.at(-0.2), z + 0.06], { sides: 8 }), deep(b.wear, 0.84)) }
      if (b.young) return
      // and the badge, with a picture from before the ears
      const z = f.front(f.at(0.42), 0.1)
      for (const s of [-1, 1]) c.add(worm([[s * 0.16, f.at(1.08), f.front(f.at(1.05), 0.08) + 0.06], [s * 0.13, f.at(0.8), f.front(f.at(0.8), 0.1)], [0, f.at(0.5), z]], [0.018, 0.018], { sides: 5, steps: 6 }), paint('#b8503a'))
      c.add(block(0.2, 0.27, 0.03, [0, f.at(0.4), z - 0.02], { sides: 8, bevel: 0.01 }), WHITE).add(block(0.09, 0.1, 0.02, [-0.03, f.at(0.44), z - 0.045], { sides: 6, bevel: 0.005 }), b.skin).ink([[-0.06, f.at(0.36), z - 0.05], [0.06, f.at(0.36), z - 0.05]])
    })
    f.limbs({ sleeve: b.wear, trousers: paint('#59566a'), shoes: paint('#4a3a34') })
    // one arm has been folded since the reform
    if (b.old) f.hold(0, [[0.35, 0, -0.42], [1.5, 0.9, 0.25]])
    const h = egg({ w: 0.58, d: 0.62, h: 1.16, y: 1.08, soft: 2.5, up: 2.3, jaw: (s) => 0.95 - 0.3 * Math.max(0, -s) ** 1.4 + 0.03 * s, bend: (s) => [0.02 * s, -0.05 * s * s] })
    const ears: Corner[][] = []
    const head = f.head((c) => {
      c.add(h.solid(24, 15), b.skin)
      stare(c, h, { y: 1.16, r: 0.245, x: 0.245, lid: b.old ? 0.34 : 0.27, brow: { color: deep(hair, 0.7), w: 0.42, thick: 0.065, up: 0.1, tilt: -0.05 } })
      // nine hundred years of Mondays, one under the other
      if (!b.young) for (const k of [-1, 1]) {
        c.add(worm([upon(h, k * 0.44, 0.94, -0.04), upon(h, k * 0.27, 0.83, 0.0), upon(h, k * 0.1, 0.91, -0.03)], [0.03, 0.075, 0.03], { sides: 7, steps: 7 }), deep(b.skin, 0.88))
        if (b.old || chief) crease(c, h, [[k * 0.42, 0.78], [k * 0.27, 0.71], [k * 0.13, 0.77]])
        crease(c, h, [[k * 0.2, 0.62], [k * 0.33, 0.48], [k * 0.32, 0.36]])
      }
      c.add(worm([upon(h, 0, 1.12, -0.03), upon(h, 0.02, 0.92, 0.13), upon(h, 0.035, 0.7, 0.2), upon(h, 0.03, 0.66, 0.05)], [0.05, 0.075, 0.075, 0.04], { sides: 8, steps: 8 }), deep(b.skin, 0.92))
      c.mouth([0.01, 0.4, 0], 0.46, -0.05, { thick: 0.045, open: 0.4, on: h, teeth: WHITE })
      // parted in the middle, since the second age
      const side = (a: number) => { const q = Math.cos(a); return q > 0.72 ? 1.78 + (0.24 * (1 - q)) / 0.28 - 0.1 : q > 0.1 ? 1.6 - (0.72 - q) * 0.9 : 0.6 }
      if (chief) {
        c.add(h.shell({ low: side, off: 0.05, sides: 34, rows: 7 }), hair).ink(h.edge(side, 0.065, 40))
        c.add(loft([[2.1, 0.3, 0.3, 0.2], [2.34, 0.36, 0.36, 0.24], [2.72, 0.33, 0.33, 0.28], [2.86, 0.16, 0.16, 0.3]], { soft: 2, sides: 14 }), hair).add(loft([[2.14, 0.35, 0.35, 0.21], [2.22, 0.36, 0.36, 0.22]], { soft: 2, sides: 14 }), gold)
      } else {
        c.add(h.shell({ low: side, off: 0.05, sides: 34, rows: 7 }), hair).ink(h.edge(side, 0.065, 40))
        const end = b.young ? 0.2 : b.old ? -1.7 : -0.9
        for (const k of [-1, 1]) for (const [a, r, l] of [[1.15, 0.13, 0.75], [1.75, 0.17, 1], [2.35, 0.18, 0.95]]) { const [x, , z] = h.at(k * a, 1.2, 0.02); c.add(worm([h.at(k * a, 1.9, -0.02), [x * 1.06, 1.15, z], [x * 1.12, 0.35, z + 0.04], [x * 1.05, end * l, z + 0.1]], [r * 0.7, r, r, 0.015], { sides: 7, steps: 10, flat: 0.7 }), a > 2 ? deep(hair, 0.88) : hair) }
        c.add(worm([[0, 2.1, 0.3], [0, 1.3, 0.62], [0, 0.4, 0.62], [0, end, 0.66]], [0.3, 0.42, 0.4, 0.03], { sides: 9, steps: 10, flat: 0.55 }), deep(hair, 0.88))
      }
      crease(c, h, [[-0.2, 1.62], [0.02, 1.65], [0.2, 1.61]])
      if (b.old) { c.add(worm([[0, 0.12, -0.52], [0.03, -0.3, -0.6], [0, -0.75, -0.5]], [0.12, 0.13, 0.01], { sides: 7, steps: 7 }), hair); teeth(c, h, []) }
    }, b.young ? 0.62 : 0.6)
    // as long as a forearm, and one hears everything with them, including the queue
    const both = [-1, 1].map((k) => b.part([k * 0.53, 1.06, 0.04], (c) => {
      const way: Corner[] = [[-k * 0.06, 0, 0], [k * 0.42 * long, 0.12 - droop * 0.1, 0.06], [k * 0.95 * long, 0.12 - droop * 0.5, 0.14], [k * 1.5 * long, 0.18 - droop * 1.25, 0.2]]
      ears.push(way)
      c.add(worm(way, [0.17, 0.25, 0.19, 0.015], { sides: 9, steps: 14, flat: 0.42 }), b.skin)
      c.add(worm(way.map(([x, y, z], i): Corner => [x * (i === 3 ? 0.86 : 1), y + (i === 3 ? 0.04 : 0), z - 0.055]), [0.07, 0.15, 0.1, 0.01], { sides: 7, steps: 10, flat: 0.45 }), pale(b.one([b.skin, paint('#c08a9a')]), 0.12))
      // a ring for each century one has stopped counting
      if (!b.young) for (let i = 0; i < (b.old ? 4 : chief ? 3 : 2); i++) { const t = 0.42 + i * 0.13; const [x, y, z] = [way[1][0] + (way[2][0] - way[1][0]) * (t * 1.6 - 0.4), way[1][1] + (way[2][1] - way[1][1]) * (t * 1.6 - 0.4), 0.1]; c.add(worm(Array.from({ length: 9 }, (_, j): Corner => [x, y - 0.2 + Math.cos(j * 0.785) * 0.1, z + Math.sin(j * 0.785) * 0.1]), [0.028, 0.028], { sides: 5, steps: 12 }), gold) }
    }, head))
    b.part([0, 0, 0], (c) => c.ink(hem(f.over(f.top + 0.4, 0.01), { soft: 2 })))
    b.spots.given = { hat: { on: head, at: [0, 2.1, 0.04], wide: 0.6 } }
    return (m) => {
      const q = f.move(m, { stride: 0.42, sway: 0.03 })
      both.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(0, k * (q.mad * 0.5 - q.up * 0.25), k * (q.up * 0.75 - q.low * 0.4 - q.shut * 0.3 + Math.max(0, q.joy) * 0.12 + Math.sin(m.time * 0.9 + i) * 0.03 - Math.abs(Math.sin(m.phase)) * 0.08 * m.going)) })
    }
  },
}
