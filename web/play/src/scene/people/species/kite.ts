import { ball, INK, slab, stroke, type Species, worm, hop } from './kit'

/** It only ever leaves when the wind does. Tied to a stone, so that it can be at work on time. */
export const kite: Species = {
  name: 'Kestrin', high: 7.4, wide: 2, skins: ['#5a8ad8', '#e87a9a', '#6ac0a0', '#f0a04a'],
  make(b) {
    const [w, up, down] = [b.some(1.6, 2), b.some(1.3, 1.6), b.some(1.9, 2.3)]
    const sail = b.part([0, 5.8, 0], (c) => {
      // four cloths, a little bent back at the sides
      for (const k of [-1, 1]) c.put({ turn: [0, k * 0.26, 0] }, () => {
        c.add(slab(k > 0 ? [[0, 0], [w, 0], [0, up]] : [[0, 0], [0, up], [-w, 0]], -0.05, 0.1), k > 0 ? b.skin : b.wear)
        c.add(slab(k > 0 ? [[0, 0], [0, -down], [w, 0]] : [[0, 0], [-w, 0], [0, -down]], -0.05, 0.1), k > 0 ? b.wear : b.skin)
        c.ink([[0, up, -0.06], [k * w, 0, -0.06], [0, -down, -0.06]], [[0, up, 0.06], [k * w, 0, 0.06], [0, -down, 0.06]], [[0, 0, -0.06], [k * w, 0, -0.06]])
        c.add(worm([[0, 0, 0.1], [k * w * 1.04, 0, 0.1]], [0.05, 0.05], { sides: 6, steps: 2 }), b.trim)
        c.add(worm([[k * w, 0, 0], [k * (w + 0.1), -0.4, 0.05], [k * (w + 0.35), -0.7, 0.1]], [0.05, 0.12, 0.02], { sides: 6, flat: 0.4 }), b.trim)
      })
      c.add(worm([[0, up * 1.05, 0.1], [0, -down * 1.02, 0.1]], [0.05, 0.05], { sides: 6, steps: 2 }), b.trim)
      for (const k of [-1, 1]) c.eye([k * 0.46, 0.18, -0.34], 0.72, 0.8, { lid: 0.3, tilt: k * 0.06, skin: b.dark })
      c.mouth([0, -0.56, -0.16], 0.66, b.one([0.14, -0.1]))
    })
    const tail = Array.from({ length: 6 }, (_, i) => b.part([0, 5.8 - down - i * 0.5, 0.1], (c) => {
      c.add(worm([[0, 0.02, 0], [0, -0.52, 0]], [0.035, 0.035], { sides: 5, steps: 2 }), INK)
      if (i % 2) for (const k of [-1, 1]) c.add(slab(k > 0 ? [[0, -0.25], [0.42, -0.48], [0.42, -0.02]] : [[0, -0.25], [-0.42, -0.02], [-0.42, -0.48]], -0.05, 0.1), i % 4 === 1 ? b.wear : b.trim)
    }))
    const stone = b.part([0, 0, 0.7], (c) => { c.add(ball(1.0, 0.7, 0.8, [0, 0.33, 0], 8), b.dark).add(worm([[-0.48, 0.3, -0.1], [0, 0.72, 0], [0.48, 0.3, 0.1]], [0.05, 0.05], { sides: 5 }), b.trim).add(stroke([[-0.22, 0.34], [0, 0.26], [0.22, 0.34]], 0.05, -0.41, 0.08), INK) }, b.ground)
    const string = b.part([0, 0.7, 0.7], (c) => { c.add(worm([[0, 0, 0], [0.1, 0.35, 0.16], [-0.06, 0.7, 0.05], [0, 1, 0]], [0.03, 0.03], { sides: 5, steps: 8 }), b.trim) })
    return (m) => {
      const [x, y] = [Math.sin(m.time * 0.8) * 0.4, Math.sin(m.time * 1.3) * 0.22]
      sail.position.set(x, 5.8 + y, 0)
      sail.rotation.set(-0.1 - m.going * 0.3, Math.sin(m.time * 0.6) * 0.16, -Math.sin(m.time * 0.8 + 0.5) * 0.14 + m.say * Math.sin(m.time * 7) * 0.05)
      tail.forEach((t, i) => { const k = (i + 1) / 6; t.position.set(x * (1 - k * 0.4) + Math.sin(sail.rotation.z) * down + Math.sin(m.time * 2.2 - i * 0.7) * 0.3 * k, 5.8 + y - down - i * 0.5, 0.1 + m.going * k * 0.9); t.rotation.set(-m.going * 0.4, 0, Math.cos(m.time * 2.2 - i * 0.7) * 0.3) })
      const { f, high } = hop(m, 0.5)
      stone.position.set(0, high * 0.35, 0.7 - f)
      stone.rotation.x = -high * 0.4
      string.position.set(0, 0.7 + stone.position.y, stone.position.z)
      string.scale.y = 5.0 + y - stone.position.y
      string.rotation.set(-0.12, 0, -x / 5)
    }
  },
}
