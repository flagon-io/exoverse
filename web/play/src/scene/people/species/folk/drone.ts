import { ball, type Corner, egg, hem, INK, loft, type Lump, pale, paint, slab, type Species, worm } from '@/scene/people/species/kit'
import { crease, stare, upon } from '@/scene/people/species/figure'
import { facets, mood } from './kin'

/** Comes on at six and is off at six. In between it hovers, since nobody has ever approved the chairs. */
export const drone: Species = {
  name: 'Hexan', high: 6, wide: 1.9, skins: ['#e8b030'], alike: true,
  cloths: ['#8a3a3c'], things: ['paper', 'case', 'mug', 'lamp'],
  make(b) {
    const chief = b.kind === 'chief'
    const [dark, brass] = [paint('#3a2a30'), paint('#e8d49c')]
    const fat = chief ? 1.3 : b.young ? 0.8 : 1
    const chest = b.part([0, 3.55, 0], (c) => {
      const r = [[-0.5, 0.26, 0.26, 0.06], [-0.42, 0.5, 0.42, 0.04], [0, 0.6, 0.48, 0], [0.42, 0.56, 0.44, 0.02], [0.68, 0.3, 0.28, 0.02], [0.8, 0.17, 0.17, 0]] as [number, number, number, number][]
      c.add(loft(r, { soft: 2.5, sides: 20 }), b.wear).ink(hem(r[1], { soft: 2.5 }), [[0, 0.66, -0.28], [0, 0.3, -0.46], [0, -0.1, -0.5], [0, -0.42, -0.39]])
      for (const y of [0.4, 0.12, -0.16]) for (const x of [-0.16, 0.16]) c.add(ball(0.1, 0.1, 0.06, [x, y, -0.455], 8), brass)
      // one stripe for each year without a day off
      for (const k of [-1, 1]) { c.add(ball(0.36, 0.14, 0.4, [k * 0.56, 0.5, 0], 10), brass); for (let i = 0; i < (chief ? 5 : 3); i++) c.add(worm([[k * (0.46 + i * 0.07), 0.44, -0.18], [k * (0.47 + i * 0.07), 0.26, -0.24]], [0.02, 0.02], { sides: 5, steps: 2 }), brass) }
      c.add(loft([[0.66, 0.24, 0.24], [0.82, 0.25, 0.25]], { soft: 2, sides: 14 }), pale(b.wear, 0.55))
    })
    // striped, curled under, and with a cork on it at work
    const tail = b.part([0, -0.5, 0.06], (c) => {
      const way = (t: number): Corner => [0, -0.12 - Math.sin(t * 1.75) * 1.35 * fat ** 0.5, 0.62 * Math.sin(t * 2.5) * 1.0 - t * t * 0.62]
      const n = 8
      for (let i = 0; i < n; i++) { const [p, q] = [i / n, (i + 1) / n]; const w = (t: number) => (0.14 + 0.42 * Math.sin(Math.min(1, t * 1.02) * 2.9) ** 0.8) * fat; c.add(worm([way(p), way((p + q) / 2), way(q + 0.02)], [w(p) * 0.95 + 0.02, w((p + q) / 2) + 0.03, w(q) * 0.9 + 0.01], { sides: 16, steps: 4 }), i % 2 ? dark : b.skin) }
      const [, y, z] = way(1)
      c.add(worm([[0, y + 0.05, z], [0, y - 0.05, z - 0.3]], [0.07, 0.03], { sides: 7, steps: 2 }), dark)
      if (!b.old) c.add(worm([[0, y - 0.03, z - 0.2], [0, y - 0.1, z - 0.46]], [0.1, 0.12], { sides: 9, steps: 2 }), paint('#c89a68'))
    }, chest)
    const legs = [-1, 1].flatMap((k) => [0, 1].map((i) => b.part([k * 0.26, -0.4, -0.1 + i * 0.26], (c) => c.add(worm([[0, 0, 0], [k * 0.3, -0.42, -0.08], [k * 0.24, -0.98, 0.06], [k * 0.2, -1.2, -0.12]], [0.075, 0.075, 0.055, 0.05], { sides: 7, steps: 10 }), dark), chest)))
    const upper = [-1, 1].map((k) => b.part([k * 0.62, 0.36, 0], (c) => c.arm([[0, 0, 0], [k * 0.36, -0.5, 0.04], [k * 0.44, -0.86, -0.28], [k * 0.36, -1.02, -0.56]], 0.13, b.wear, { side: k, size: 0.6, hand: dark, cuff: brass }), chest))
    const lower = [-1, 1].map((k) => b.part([k * 0.5, -0.12, -0.12], (c) => c.arm([[0, 0, 0], [k * 0.36, -0.32, -0.12], [k * 0.2, -0.46, -0.5]], 0.085, dark, { side: k, size: 0.46, hand: dark, cuff: dark }), chest))
    const h = egg({ w: 0.72, d: 0.54, h: 0.62, y: 0.6, soft: 2.3, up: 2.2, jaw: (s) => 1 - 0.36 * Math.max(0, -s) })
    const head = b.part([0, 0.78, -0.04], (c) => {
      c.add(h.solid(24, 12), b.skin)
      // eyes for every direction, and none of them is out of the window
      for (const k of [-1, 1]) c.add(egg({ w: 0.24, h: 0.42, d: 0.36, y: 0.72, z: -0.02, soft: 2.1, up: 2.1 }).solid(14, 9).map((g) => g.rotateZ(-k * 0.0).translate(k * 0.62, 0, 0)), dark)
      facets(c, h, 0.6, 0.74, 0.5, 0.7, 0.95, 0.17)
      stare(c, h, { x: 0.215, y: 0.72, r: 0.2, brow: { color: dark, w: 0.34, thick: 0.08, up: 0.05, tilt: 0.1 } })
      c.mouth([0, 0.3, 0], 0.26, -0.06, { thick: 0.045, open: 0.45, on: h })
      for (const k of [-1, 1]) c.add(worm([upon(h, k * 0.2, 0.22, 0), [k * 0.26, 0.06, -0.5], [k * 0.08, -0.02, -0.56]], [0.08, 0.07, 0.015], { sides: 7, steps: 6 }), dark)
      crease(c, h, [[-0.32, 0.48], [-0.21, 0.44], [-0.1, 0.47]], [[0.32, 0.48], [0.21, 0.44], [0.1, 0.47]])
      if (b.young) return
      const top = [[1.04, 0.5, 0.42], [1.1, 0.52, 0.44], [1.3, 0.52, 0.44], [1.36, 0.42, 0.36]] as [number, number, number][]
      c.add(loft(top, { soft: 2.2, sides: 20 }), b.wear).ink(hem(top[1], { soft: 2.2 })).add(slab([[-0.4, 1.03], [0.4, 1.03], [0.32, 1.12], [-0.32, 1.12]], -0.66, 0.3), INK).add(ball(0.13, 0.13, 0.06, [0, 1.22, -0.44], 8), brass)
    }, chest)
    const horns = [-1, 1].map((k) => b.part([k * 0.2, 1.02, -0.3], (c) => c.add(worm([[0, 0, 0], [k * 0.12, 0.42, -0.12], [k * 0.36, 0.5, -0.42]], [0.04, 0.045, 0.06], { sides: 6, steps: 7 }), dark), head))
    const glass = paint('#dfe8f0')
    const fly = (k: number, l: number, w: number) => (c: Lump) => { const s = Array.from({ length: 13 }, (_, i): [number, number] => { const a = (i / 12) * Math.PI * 2; return [k * (l / 2 - (l / 2) * Math.cos(a)), w * Math.sin(a) * (0.62 + 0.38 * Math.sin(a / 2) ** 2)] }).slice(0, 12); c.add(slab(s, -0.015, 0.03), glass).ink([...s, s[0]].map(([x, y]): Corner => [x, y, -0.02]), [[k * 0.1, 0, -0.022], [k * l * 0.9, 0.04, -0.022]], [[k * l * 0.4, 0.02, -0.022], [k * l * 0.62, w * 0.62, -0.022]], [[k * l * 0.45, 0.02, -0.022], [k * l * 0.68, -w * 0.55, -0.022]]) }
    const size = b.young ? 0.7 : 1
    const wings = [-1, 1].flatMap((k) => [b.part([k * 0.2, 0.5, 0.42], fly(k, 2.0 * size, 0.38 * size), chest), b.part([k * 0.2, 0.2, 0.46], fly(k, 1.4 * size, 0.3 * size), chest)])
    b.spots.hand = { on: upper[1], at: [0.32, -1.3, -0.64], wide: 0.24 }
    return (m) => {
      const q = mood(m)
      chest.position.y = 3.55 + Math.sin(m.time * 2.3) * 0.1 + q.up * 0.15 - q.shut * 0.25
      chest.rotation.set(-0.28 * m.going, 0, Math.sin(m.time * 1.4) * 0.03)
      head.rotation.set(0.24 * m.going - q.up * 0.1, Math.sin(m.time * 0.7) * 0.22, m.say * Math.sin(m.time * 6) * 0.05)
      tail.rotation.x = 0.35 * m.going + Math.sin(m.time * 2.3 - 0.7) * 0.06 - q.mad * 0.45
      legs.forEach((o, i) => (o.rotation.x = 0.4 * m.going + Math.sin(m.time * 2.3 - 1 - i) * 0.08))
      wings.forEach((o, i) => { const k = i < 2 ? -1 : 1; o.rotation.set(0, k * 0.5, k * ((i % 2 ? -0.28 : 0.42) + Math.sin(m.time * 38 + (i % 2) * 1.6) * 0.26)) })
      upper.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(m.say * Math.max(0, Math.sin(m.time * 3.4 + i * 2.4)) * 0.7 + Math.sin(m.time * 2.3 - 0.5) * 0.04, 0, k * 0.06) })
      lower.forEach((o, i) => (o.rotation.x = Math.sin(m.time * 3 + i * 3) * 0.12 * (1 - m.going)))
      horns.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.set(q.mad * 0.8 - q.up * 0.5 + Math.sin(m.time * 2 + i) * 0.08, 0, -k * (q.low * 0.7 + q.shut * 0.6)) })
    }
  },
}
