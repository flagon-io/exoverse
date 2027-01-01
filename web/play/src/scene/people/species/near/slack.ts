import { ball, block, type Corner, deep, egg, loft, pale, paint, type Ring, type Species, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, upon } from '@/scene/people/species/figure'

/** Bought his skin to grow into. It is taken in at the back with pegs, and lets go of its own accord. */
export const slack: Species = {
  name: 'Flobb', high: 6, wide: 1.4, skins: ['#c6bcc0', '#bdb8c4', '#cdbfb8', '#b8b6b4'],
  cloths: ['#c0443a', '#b03c40', '#cc5a44'], things: ['paper', 'mug', 'book', 'bag', 'umbrella'],
  make(b) {
    const much = b.young ? 1.35 : b.old ? 1.3 : b.some(0.75, 1.15)
    const f = figure(b, { hip: b.young ? 1.7 : 2.45, trunk: b.young ? 1.15 : 1.5, shoulders: b.some(0.32, 0.38), hips: b.some(0.36, 0.44), depth: 0.27, belly: b.some(0, 0.5), stoop: b.old ? 1.6 : b.some(0.7, 1.1), neck: 0.44, thick: 0.86, arm: 1.05, hand: 1.05 })
    const [under, pink, wood] = [deep(b.skin, 0.87), paint('#c89a9c'), paint('#dcb070')]
    f.trunk((c) => {
      f.shirt(c, paint('#efe6d2'), { low: 0.0, off: 0.02 })
      f.gown(c, b.wear, { to: f.at(-0.3), flare: 0.12, off: 0.065, gap: 0.24 })
      f.buttons(c, wood, [0.02, 0.24, 0.46], { x: 0.0, off: 0.05, r: 0.055 })
      for (const s of [-1, 1]) c.add(block(0.2, 0.2, 0.07, [s * 0.24, f.at(0.02), f.front(f.at(0.02), 0.08) + 0.04], { sides: 8 }), deep(b.wear, 0.82))
      // it lies around the neck like a scarf
      const z = f.over(f.top + 0.2)[3]!
      for (let i = 0; i < 3; i++) { const [y, r] = [f.top + 0.1 + i * 0.13, 0.34 - i * 0.055]; c.add(loft([[y - 0.08, r * 0.8, r * 0.8, z], [y - 0.05, r, r * 0.98, z - 0.05], [y + 0.04, r * 0.92, r * 0.9, z - 0.03], [y + 0.09, r * 0.6, r * 0.6, z]], { soft: 2.1, sides: 18 }), i % 2 ? under : b.skin) }
    })
    f.limbs({ sleeve: b.wear, short: true, trousers: paint('#6a6470'), feet: 'shoe', shoes: paint('#7a4a34') })
    /** Folds that have slid down something and stay there. */
    const sag = (y: number, r: number, n: number, on: Parameters<typeof b.part>[2], x = 0) => b.part([0, 0, 0], (c) => { for (let i = 0; i < n; i++) { const [h, w] = [y + i * 0.11, r * (1.06 - i * 0.07)]; const ring: Ring[] = [[h - 0.075, w * 0.7, w * 0.72, 0, x], [h - 0.05, w, w * 1.04, 0.01, x], [h + 0.03, w * 0.92, w * 0.96, 0, x], [h + 0.085, w * 0.6, w * 0.62, 0, x]]; c.add(loft(ring, { soft: 2.2, sides: 12 }), i % 2 ? under : b.skin) } }, on)
    f.fores.forEach((o, i) => {
      const y = -0.62
      sag(y, 0.155 * much ** 0.5, b.young ? 2 : 3, o)
      // what hangs under the arm moves by itself, a moment later
      b.part([0, -0.05, 0.05], (c) => c.add(worm([[0, 0.12, 0], [0, -0.1, 0.16 * much], [0, -0.38, 0.03]], [0.05, 0.12, 0.03], { sides: 8, steps: 7, flat: 0.5 }), b.skin), o)
      if (i) b.part([0, 0.05, 0.16], (c) => peg(c, 0), o).rotation.x = -1.9
    })
    f.shins.forEach((o) => sag(-1.02 * (b.young ? 0.66 : 1), 0.18 * much ** 0.4, 2, o))
    function peg(c: Parameters<Parameters<typeof b.part>[1]>[0], x: number) { for (const k of [-1, 1]) c.add(block(0.05, 0.3, 0.075, [x + k * 0.04, 0.12, 0], { sides: 6, bevel: 0.012 }), k > 0 ? wood : deep(wood, 0.86)); c.add(block(0.15, 0.03, 0.085, [x, 0.14, 0], { sides: 6, bevel: 0.008 }), paint('#9aa0a8')) }
    const h = egg({ w: 0.6, d: 0.6, h: 0.98, y: 1.0, soft: 2.6, up: 2.4, jaw: (s) => 0.98 - 0.1 * Math.max(0, -s) })
    const hair = b.old ? paint('#f0ece4') : b.one(['#6a4a3a', '#8a8078', '#3a343c'].map(paint))
    const head = f.head((c) => {
      c.add(h.solid(24, 14), b.skin)
      stare(c, h, { x: 0.225, y: 1.12, r: 0.225, lid: 0.2, brow: { color: hair, w: 0.34, thick: 0.08, up: 0.17, tilt: -0.16 } })
      // the forehead has come down as far as the eyes let it
      for (let i = 0; i < 3; i++) { const y = 1.46 + i * 0.14; c.add(worm([h.at(-1.15, y + 0.02, -0.02), h.at(-0.5, y - 0.02 - 0.03 * much, 0.03), h.at(0, y + 0.02, 0.035), h.at(0.5, y - 0.02 - 0.03 * much, 0.03), h.at(1.15, y + 0.02, -0.02)], [0.03, 0.085, 0.07, 0.085, 0.03], { sides: 8, steps: 14 }), i % 2 ? under : b.skin) }
      for (const k of [-1, 1]) {
        c.add(worm([upon(h, k * 0.43, 0.98, -0.04), upon(h, k * 0.24, 0.8 - 0.05 * much, 0.02), upon(h, k * 0.07, 0.93, -0.04)], [0.03, 0.1, 0.03], { sides: 8, steps: 8 }), under)
        crease(c, h, [[k * 0.4, 0.8], [k * 0.26, 0.72], [k * 0.12, 0.78]])
      }
      c.add(worm([upon(h, 0, 1.04, -0.03), upon(h, 0.02, 0.8, 0.12), upon(h, 0.03, 0.62 - 0.08 * much, 0.13)], [0.06, 0.11, 0.15], { sides: 9, steps: 8 }), b.skin)
      c.mouth([0, 0.4, 0], 0.4, -0.12, { thick: 0.05, open: 0.42, on: h })
      if (b.old) c.add(h.shell({ low: (a) => 0.8 - 0.1 * Math.cos(a), high: () => 1.18, off: (a) => (Math.cos(a) > 0.15 ? 0 : 0.09), sides: 26, rows: 3 }), hair)
      else for (let i = 0; i < 6; i++) { const t = (i - 2.5) / 2.5; c.add(worm([[t * 0.42, 1.88 - t * t * 0.16, 0.1], [t * 0.2, 2.02, -0.14 + 0.02 * i], [t * 0.1 - 0.3, 1.88, -0.34]], [0.02, 0.028, 0.012], { sides: 5, steps: 8 }), hair) }
      for (const k of [-1, 1]) c.add(worm([[k * 0.55, 1.12, 0.06], [k * 0.72, 1.0, 0.1], [k * 0.68, 0.62 - 0.12 * much, 0.1]], [0.09, 0.13, 0.11], { sides: 8, steps: 8, flat: 0.6 }), b.skin)
    }, b.young ? 0.72 : 0.66)
    // cheeks, down to the collar
    const jowls = [-1, 1].map((k) => b.part([k * 0.32, 0.66, -0.36], (c) => { const l = 0.74 * much; const way: Corner[] = [[k * 0.04, 0.14, 0.03], [k * 0.12, -0.18, -0.06], [k * 0.07, -l, 0.0]]; c.add(worm(way, [0.11, 0.2, 0.24], { sides: 10, steps: 9, flat: 0.72 }), b.skin).add(ball(0.34, 0.26, 0.3, [k * 0.07, -l, 0], 9), pale(pink, 0.15)) }, head))
    // gathered at the back, and that is all that holds it
    for (const [x, y, t] of b.young ? [[0, 1.6, 0.3]] : [[-0.2, 1.72, 0.5], [0.14, 1.62, 0.1], [0.02, 1.1, -0.4]]) {
      const [, , z] = h.at(Math.PI, y)
      b.part([x, y, z], (c) => { c.add(worm([[-0.24, -0.06, -0.08], [0, 0.02, 0.18], [0.24, -0.06, -0.08]], [0.06, 0.12, 0.06], { sides: 7, steps: 7 }), under); c.put({ z: 0.2, turn: [1.1, 0, t * 0.5] }, () => peg(c, 0)) }, head)
    }
    b.spots.given = { hat: { on: head, at: [0, 1.86, 0], wide: 0.62 } }
    return (m) => {
      const q = f.move(m, { stride: 0.48, sway: 0.06 })
      jowls.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(Math.sin(m.phase * 2 - 1.2) * 0.22 * m.going + m.say * Math.sin(m.time * 11) * 0.1, 0, k * 0.1 + Math.sin(m.phase - 0.9) * 0.24 * m.going + Math.sin(m.time * 1.2 - 0.5) * 0.03); o.scale.y = 1 - q.up * 0.12 + q.low * 0.12 })
    }
  },
}
