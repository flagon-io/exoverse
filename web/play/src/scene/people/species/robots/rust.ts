import { ball, block, type Corner, deep, egg, hem, INK, loft, pale, paint, plate, type Species, worm, step } from '@/scene/people/species/kit'
import { dot, mood } from '@/scene/people/species/folk/kin'

/** Eleven feet of something that was for war, or for potatoes. It waters things now. */
export const rust: Species = {
  name: 'Oxidon', high: 11.2, wide: 3, skins: ['#b8653a', '#a8583c', '#c07a4a', '#9a6248'],
  make(b) {
    const [old, steel, leaf] = [paint(b.one(['#5a9088', '#6a88a0', '#8a9a68'])), paint('#8a8488'), paint('#6aa04a')]
    const y = 7.0
    const g = egg({ w: 1.95, h: 1.72, d: 1.75, soft: 2.15, up: 2.15 })
    const body = b.part([0, y, 0], (c) => {
      c.add(g.solid(32, 20), b.skin)
      // riveted, repainted once, and rained on since
      const seam = (yy: number) => { c.add(loft([[yy - 0.09, 0.1, 0.1], [yy - 0.08, 1, 1], [yy + 0.08, 1, 1], [yy + 0.09, 0.1, 0.1]].map(([h, k]) => { const r = Math.sqrt(Math.max(0, 1 - ((h as number) / 1.72) ** 2)); return [h, k * (1.95 * r + 0.05), k * (1.75 * r + 0.05)] }) as [number, number, number][], { soft: 2.15, sides: 32 }), deep(b.skin, 0.8)); for (let i = 0; i < 18; i++) { const a = i * 0.349; c.add(ball(0.12, 0.12, 0.12, g.at(a, yy, 0.05), 6), pale(b.skin, 0.2)) } }
      seam(0.85); seam(-0.75)
      const patch = (a: number, yy: number, w: number, h: number, color: Parameters<typeof c.add>[1]) => { const [x, h2, z] = g.at(a, yy, -0.03); c.put({ x, y: h2, z, turn: [-yy * 0.42, -a, 0.06] }, () => { c.add(plate(w, h, [0, 0, -0.06], { soft: 5, deep: 0.14 }), color); for (const p of [-1, 1]) for (const q of [-1, 1]) dot(c, [p * w * 0.38, q * h * 0.36, -0.075], 0.04, deep(b.skin, 0.55)) }) }
      patch(-1.0, 0.1, 0.8, 0.66, old); patch(1.75, 0.3, 1.0, 0.7, old); patch(2.7, -0.2, 0.8, 0.8, deep(b.skin, 0.72))
      // the face was a hatch. It opened up with time
      c.add(plate(1.9, 1.28, [0, 0.12, -1.72], { soft: 3.4, deep: 0.5 }), deep(b.skin, 0.62))
      for (const k of [-1, 1]) { c.eye([k * 0.44, 0.24, -1.8], 0.66, 0.66, { soft: 2, pupil: [0.36, 0.4], lid: 0.22, skin: deep(b.skin, 0.84), white: paint('#ffeeb0') }); c.brow([k * 0.44, 0.68, -1.8], 0.6, k * -0.16, deep(b.skin, 0.4), 0.13) }
      c.mouth([0, -0.3, -1.78], 0.74, 0.16, { thick: 0.07, open: 0.3 })
      // a chimney, out of use, but warm
      c.add(loft([[1.3, 0.38, 0.38, 0.35, 0.75], [2.5, 0.32, 0.32, 0.35, 0.75], [2.52, 0.42, 0.42, 0.35, 0.75], [2.7, 0.42, 0.42, 0.35, 0.75]], { soft: 2, sides: 16 }), steel).ink(hem([2.6, 0.43, 0.43, 0.35, 0.75], { soft: 2, sides: 16 }))
      // a bed of leeks on the shoulder, in earth and behind a board
      c.add(egg({ w: 0.72, h: 0.16, d: 0.55, y: 1.5, z: 0.1, soft: 2.6 }).solid(16, 7).map((o) => o.rotateZ(0.3).translate(-0.38, 0.02, 0)), paint('#6a4a3a'))
      for (const [x, z, h] of [[-1.0, 0.1, 0.42], [-0.62, -0.25, 0.56], [-0.66, 0.38, 0.48]] as const) {
        c.add(worm([[x, 1.36, z], [x - 0.03, 1.6 + h, z]], [0.11, 0.1], { sides: 8, steps: 2 }), paint('#f4f0dc'))
        for (const [a, b] of [[-0.34, 0.42], [0.3, 0.5], [-0.05, 0.66]]) c.add(worm([[x - 0.03, 1.56 + h, z], [x + a * 0.6, 1.6 + h + b * 0.7, z], [x + a * 1.3, 1.6 + h + b, z + a * 0.3]], [0.1, 0.08, 0.03], { sides: 6, steps: 5 }), leaf)
      }
    })
    // the chimney is still warm, so there is a kettle on it. The lid hops when it boils
    const enamel = paint(b.one(['#5a8ad0', '#e0604c', '#e8c040']))
    b.part([0.75, 2.7, 0.35], (c) => {
      c.add(loft([[0, 0.5, 0.5], [0.12, 0.56, 0.56], [0.5, 0.46, 0.46], [0.62, 0.3, 0.3]], { soft: 2, sides: 18 }), enamel).ink(hem([0.02, 0.5, 0.5], { soft: 2, sides: 18 }))
      c.add(worm([[0, 0.22, -0.42], [0, 0.34, -0.72], [0, 0.62, -0.86]], [0.13, 0.09, 0.07], { sides: 8, steps: 5 }), enamel)
      c.add(worm(Array.from({ length: 7 }, (_, i): Corner => { const a = -1.35 + i * 0.45; return [0, 0.5 + Math.cos(a) * 0.56, Math.sin(a) * 0.46] }), [0.05, 0.05], { sides: 6, steps: 14 }), steel)
    }, body)
    const lid = b.part([0.75, 3.3, 0.35], (c) => { c.add(loft([[0, 0.33, 0.33], [0.08, 0.3, 0.3], [0.13, 0.06, 0.06]], { soft: 2, sides: 16 }), pale(enamel, 0.2)).add(ball(0.17, 0.15, 0.17, [0, 0.17, 0], 8), INK) }, body)
    // like a heron, from the parts of a bridge
    const hip = 5.7
    const [up, low] = [2.6, 3.05]
    const legs = [-1, 1].map((k) => b.part([k * 1.05, hip, 0.1], (c) => { c.add(ball(0.72, 0.72, 0.72, [0, 0, 0], 12), steel); c.add(worm([[0, 0, 0], [0, -up, 0.75]], [0.2, 0.17], { sides: 10, steps: 2 }), b.skin).add(worm([[0.2 * k, -0.3, -0.05], [0.16 * k, -up + 0.3, 0.5]], [0.06, 0.06], { sides: 6, steps: 2 }), steel) }, b.ground))
    const shins = legs.map((o) => b.part([0, -up, 0.75], (c) => {
      c.add(ball(0.52, 0.52, 0.56, [0, 0, 0], 11), old).add(worm([[0, 0, 0], [0, -low + 0.35, -0.72]], [0.16, 0.13], { sides: 10, steps: 2 }), b.skin)
      c.sole([0, -low + 0.3, -0.74], (c) => { c.add(loft([[-low - 0.05, 0.5, 0.62, -0.85], [-low + 0.1, 0.5, 0.62, -0.85], [-low + 0.34, 0.24, 0.26, -0.75]], { soft: 3, sides: 16 }), steel)
      for (const x of [-0.26, 0.26]) c.add(block(0.34, 0.16, 0.5, [x, -low + 0.03, -1.52], { sides: 7 }), deep(steel, 0.8)) })
    }, o, true))
    const hands = [-1, 1].map((k) => b.part([k * 1.86, y + 0.1, -0.15], (c) => {
      c.add(ball(0.6, 0.6, 0.6, [0, 0, 0], 11), steel)
      c.add(worm([[0, 0, 0], [k * 0.62, -0.85, 0]], [0.15, 0.13], { sides: 9, steps: 2 }), b.skin).add(ball(0.36, 0.36, 0.36, [k * 0.62, -0.85, 0], 9), old).add(worm([[k * 0.62, -0.85, 0], [k * 0.46, -1.35, -1.0]], [0.12, 0.11], { sides: 9, steps: 2 }), b.skin)
      const [x, yy, z] = [k * 0.46, -1.35, -1.0]
      for (const [p, q] of [[-0.2, 0.12], [0.2, 0.12], [0, -0.22]]) c.add(worm([[x, yy, z], [x + p * 1.3, yy + q * 1.3, z - 0.22], [x + p * 0.6, yy + q * 0.6, z - 0.46]], [0.1, 0.09, 0.05], { sides: 7, steps: 6 }), steel)
      if (k < 0) return
      // for the window boxes on the second floor
      const can = paint('#4a90a8')
      c.add(worm(Array.from({ length: 9 }, (_, i): Corner => { const a = -1.4 + i * 0.35; return [x, yy - 0.42 + Math.cos(a) * 0.44, z - 0.5 + Math.sin(a) * 0.44] }), [0.05, 0.05], { sides: 6, steps: 16 }), can)
      c.add(loft([[yy - 1.18, 0.42, 0.42, z - 0.5, x], [yy - 0.45, 0.38, 0.38, z - 0.5, x], [yy - 0.42, 0.3, 0.3, z - 0.5, x]], { soft: 2, sides: 16 }), can).add(worm([[x, yy - 0.98, z - 0.85], [x, yy - 0.4, z - 1.45]], [0.1, 0.07], { sides: 8, steps: 2 }), can).add(ball(0.32, 0.2, 0.26, [x, yy - 0.36, z - 1.5], 9), pale(can, 0.25))
    }))
    return (m) => {
      const q = mood(m)
      const t = (i: number) => m.phase + i * Math.PI
      step(legs, m, { mids: shins, bend: -1, sway: 0.18, lift: 0.14 })
      b.body.position.y = m.ride + Math.sin(m.time * 1.1) * 0.03
      body.rotation.set(-0.05 * m.going + q.low * 0.08, Math.sin(m.time * 0.4) * 0.12 * (1 - m.going), -m.lean * 0.05 + Math.sin(m.time * 0.6) * 0.015)
      hands.forEach((o, i) => { const pour = i ? Math.max(0, Math.sin(m.time * 0.4) * 5 - 4) * (1 - m.going) * 0.3 : 0; o.rotation.set(-Math.sin(t(i)) * 0.2 * m.going + pour * -0.6 + (i ? 0 : m.say * Math.max(0, Math.sin(m.time * 2.4)) * 0.6), 0, 0) })
      const boil = Math.max(0, Math.sin(m.time * 0.5) * 3 - 2)
      lid.position.y = 3.3 + Math.abs(Math.sin(m.time * 11)) * 0.07 * boil
      lid.rotation.z = Math.sin(m.time * 23) * 0.1 * boil
    }
  },
}
