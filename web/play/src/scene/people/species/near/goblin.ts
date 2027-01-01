import { ball, block, type Corner, deep, egg, hem, INK, loft, pale, paint, slab, type Species, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, teeth, upon } from '@/scene/people/species/figure'

/** Swaps things, for the fun of it. Everything on it was somebody else's this morning. */
export const goblin: Species = {
  name: 'Haggelin', high: 3.8, wide: 1.3, skins: ['#8f9ad0', '#848fca', '#9aa2d6', '#7f8cc0'],
  cloths: ['#7a4a2c', '#6a4430', '#8a5a34'], things: ['bag', 'watch', 'lamp', 'book'],
  make(b) {
    const boss = b.kind === 'boss'
    const [ear, nose] = [b.some(0.85, 1.25), b.young ? 0.5 : b.old ? 1.35 : b.some(0.8, 1.2)]
    const up = b.some(-0.15, 0.5)
    const brass = paint('#d8a83a')
    const f = figure(b, { hip: 1.2, trunk: 1.1, shoulders: boss ? 0.6 : b.some(0.42, 0.5), hips: boss ? 0.62 : b.some(0.42, 0.52), depth: 0.36, belly: boss ? 1.3 : b.young ? 0.4 : b.some(0.5, 0.95), stoop: b.old ? 1.6 : 1, neck: 0.22, arm: 1.32, thick: 0.95, hand: 1.25, fingers: 4, stance: 1.15 })
    const shirt = b.one(['#d8c8a0', '#b8604a', '#5a7a88', '#c8a23a'].map(paint))
    f.trunk((c) => {
      f.shirt(c, shirt, { low: -0.1, off: 0.03 })
      if (b.young) return
      f.gown(c, b.wear, { to: 0.72, flare: 0.14, off: 0.075, gap: 0.5 })
      f.belt(c, paint('#3a2a20'), 0.02, { off: 0.12, high: 0.15, buckle: brass })
      // pockets on pockets. In the last one there is another one like this one
      for (const [x, t, w, s] of [[-0.33, 0.52, 0.24, 0.06], [0.36, 0.56, 0.2, -0.08], [-0.4, -0.2, 0.27, -0.05], [0.42, -0.18, 0.3, 0.07]]) {
        const r = f.over(f.at(t), 0.09)
        const z = -r[2] * (1 - Math.min(0.96, Math.abs(x) / r[1]) ** 2.6) ** (1 / 2.6) + r[3]!
        c.put({ x, y: f.at(t), z: z - 0.01, turn: [0, -x * 1.5, s] }, () => { c.add(block(w, w * 0.95, 0.12, [0, 0, 0], { sides: 9 }), deep(b.wear, 0.8)).add(slab([[-w * 0.55, w * 0.1], [w * 0.55, w * 0.1], [w * 0.55, w * 0.5], [-w * 0.55, w * 0.5]], -0.09, 0.07), deep(b.wear, 0.62)).add(ball(0.06, 0.06, 0.04, [0, w * 0.18, -0.1], 6), brass) })
      }
      // what is too good for a pocket
      const z = f.front(f.at(0.1), 0.13)
      c.add(worm([[0.16, f.at(0.0), z + 0.03], [0.24, f.at(-0.18), z - 0.05], [0.4, f.at(-0.1), z + 0.12]], [0.018, 0.018], { sides: 5, steps: 6 }), brass)
      for (const [x, l] of [[0.18, 0.2], [0.24, 0.26], [0.3, 0.18]]) c.add(block(0.045, l, 0.03, [x, f.at(-0.17) - l / 2, z - 0.05], { sides: 5, bevel: 0.005 }), paint('#b9c0c8'))
    })
    f.limbs({ sleeve: shirt, short: b.young, trousers: paint('#4a5060'), feet: 'toes', hand: b.skin })
    // both hands out: this one, or that one
    if (!b.young) { f.hold(0, [[0.55, 0, -0.34], [1.35, 0.95, 0.2]]); f.hold(1, [[0.5, 0, 0.36], [1.3, -0.95, -0.2]]); b.spots.hand = undefined }
    const h = egg({ w: 0.82, d: 0.72, h: 0.82, y: 0.84, soft: 2.5, up: 2.3, jaw: (s) => 0.98 - 0.16 * Math.max(0, -s) - 0.1 * Math.max(0, s), bend: (s) => [0, -0.12 * Math.max(0, -s)] })
    const head = f.head((c) => {
      c.add(h.solid(26, 14), b.skin)
      stare(c, h, { x: 0.3, y: 1.02, r: b.young ? 0.3 : 0.25, white: paint('#fff3c4'), pupil: 0.24, brow: { color: deep(b.skin, 0.42), w: 0.46, thick: 0.11, up: 0.03, tilt: -0.12 } })
      if (!b.young) for (const k of [-1, 1]) crease(c, h, [[k * 0.52, 0.8], [k * 0.36, 0.7], [k * 0.2, 0.74]], [[k * 0.62, 1.08], [k * 0.7, 1.14]])
      // a snout, short and wide, that is always up in the air
      const w = 0.36 + nose * 0.1
      c.add(ball(w, w * 0.7, 0.42, [0.02, 0.68, h.front(0, 0.68) - 0.07], 12), deep(b.skin, 0.9))
      for (const k of [-1, 1]) c.add(ball(0.085, 0.11, 0.05, [0.02 + k * w * 0.22, 0.68, h.front(0, 0.68) - 0.265], 7), deep(b.skin, 0.35))
      // the lower lip has the last word
      c.mouth([0, 0.33, 0], 0.88, 0.06, { thick: 0.055, open: 0.34, on: h })
      c.add(worm([upon(h, -0.36, 0.28, -0.01), upon(h, 0, 0.17, 0.06), upon(h, 0.36, 0.28, -0.01)], [0.03, 0.085, 0.03], { sides: 7, steps: 8 }), pale(b.skin, 0.18))
      teeth(c, h, [[-0.27, 0.27, 0.09, 0.17], [0.22, 0.26, 0.08, 0.12], [0.33, 0.29, 0.08, 0.2]], paint('#f4e4a8'))
      if (b.old) c.add(slab([[0.08, 0.24], [0.17, 0.24], [0.16, 0.38], [0.09, 0.37]], h.front(0.12, 0.3) - 0.09, 0.06), paint('#f4e4a8'))
      const hair = b.old ? paint('#e8e4d8') : paint('#3a3028')
      if (b.old || b.roll() < 0.5) for (const [x, t] of [[-0.12, -0.35], [0.0, 0.06], [0.13, 0.42]]) c.add(worm([[x, 1.6, 0.02], [x + t * 0.4, 1.98, 0.05], [x + t, 2.05, 0.14]], [0.035, 0.03, 0.008], { sides: 5, steps: 6 }), hair)
      else c.add(worm([[0, 1.55, 0.1], [0, 1.9, 0.12], [0.08, 2.24, 0.3], [0.22, 2.12, 0.55]], [0.13, 0.09, 0.17, 0.01], { sides: 7, steps: 9 }), hair).add(loft([[1.76, 0.12, 0.12, 0.12], [1.86, 0.12, 0.12, 0.12]], { soft: 2, sides: 9 }), paint('#c0432f'))
      if (boss) {
        // a watchmaker's glass, to mend what comes back
        c.add(loft([[0, 0.2, 0.2], [0.22, 0.25, 0.25]], { soft: 2, sides: 14 }).map((g) => g.rotateX(-Math.PI / 2).translate(0.3, 1.02, h.front(0.3, 1) - 0.12)), INK).ink(hem([0, 0.25, 0.25], { soft: 2 }).map(([x, , z]): Corner => [0.3 + x, 1.02 + z, h.front(0.3, 1) - 0.35]))
      }
    }, b.young ? 0.72 : 0.78)
    const ears = [-1, 1].map((k) => b.part([k * 0.74, 0.92, 0.06], (c) => {
      const p: [number, number][] = [[-0.06, 0.24], [0.4 * ear, 0.36 + up * 0.5], [1.25 * ear, 0.3 + up], [0.92 * ear, 0.02 + up * 0.5], ...(k > 0 ? [[0.76 * ear, 0.06 + up * 0.4], [0.7 * ear, -0.13 + up * 0.3]] as [number, number][] : []), [0.4 * ear, -0.24], [-0.04, -0.24]]
      const draw = (s: number, z: number, deepness: number, color: T, shift = 0) => c.add(slab(p.map(([x, y]): [number, number] => [k * (x * s + shift), y * s]), z, deepness), color)
      type T = Parameters<typeof c.add>[1]
      c.put({ turn: [0, k * 0.36, 0] }, () => { draw(1, -0.04, 0.1, b.skin); draw(0.66, -0.055, 0.03, deep(b.one([b.skin, paint('#c8804a')]), 0.82), 0.07); c.ink([...p, p[0]].map(([x, y]): Corner => [k * x, y, -0.045])); if (!b.young && k < 0) c.add(worm(Array.from({ length: 9 }, (_, j): Corner => [k * 0.5 * ear + Math.sin(j * 0.785) * 0.1, -0.3 + Math.cos(j * 0.785) * 0.1, 0]), [0.03, 0.03], { sides: 5, steps: 12 }), brass) })
    }, head))
    return (m) => {
      const q = f.move(m, { stride: 0.75, sway: 0.09 })
      // an old one in each hand, weighed against the other
      const weigh = Math.sin(m.time * 1.4) * 0.16 * (1 - m.going)
      if (!b.young) { f.fores[0].rotation.x += weigh; f.fores[1].rotation.x -= weigh }
      ears.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(0, k * (q.mad * 0.6 - q.up * 0.2), k * (q.up * 0.5 - q.low * 0.55 - q.shut * 0.6 + Math.max(0, Math.sin(m.time * 0.8 + i * 3) * 20 - 19) * 0.3)) })
    }
  },
}
