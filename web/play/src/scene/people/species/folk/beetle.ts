import { type Corner, deep, egg, INK, loft, pale, paint, plate, slab, type Species, step, WHITE, worm } from '@/scene/people/species/kit'
import { arms, bob, eyes, facets, feelers, mood } from './kin'

/** A back door that shines, four arms for the piano, and very little neck. */
export const beetle: Species = {
  name: 'Karstok', high: 5.1, wide: 1.9, skins: ['#2f9a80', '#d0432f', '#3a62b8', '#e89a2c', '#7a4a98', '#5a5f72', '#8aaa30'],
  cloths: ['#e8b23a', '#7a5a3a', '#efdcb4', '#c9542f', '#3a4660'], things: ['case', 'lamp', 'mug', 'bag', 'book'],
  make(b) {
    const big = b.kind === 'foreman'
    const broad = big ? 1.14 : b.young ? 0.86 : b.some(0.92, 1.06)
    // whoever has yet to set is still white
    const shell = b.young ? pale(b.skin, 0.72) : b.skin
    const under = b.young ? pale(b.skin, 0.86) : b.skin.clone().lerp(paint('#6a5a58'), 0.45).multiplyScalar(0.72)
    const mark = b.one([pale(b.skin, 0.7), paint('#ffd84a'), deep(b.skin, 0.35)])
    const pattern = b.young ? 'plain' : b.one(['spots', 'bands', 'halves', 'plain', 'rim'])
    const horn = b.young ? 'none' : big ? b.one(['one', 'jaws', 'two']) : b.one(['none', 'none', 'one', 'jaws', 'two'])
    b.part([0, 0, 0], (c) => {
      const belly = egg({ w: 1.2 * broad, h: 1.42, d: 0.92, y: 2.5, z: -0.06, soft: 2.5, up: 2.3 })
      c.add(belly.solid(24, 14), under)
      for (const y of [1.55, 1.95, 2.35, 2.75]) c.ink(Array.from({ length: 11 }, (_, i) => belly.at(-0.9 + (i / 10) * 1.8, y, 0.015)))
      if (!b.young) {
        const low = (a: number) => 1.75 + 0.25 * Math.abs(Math.sin(a / 2)) + (big ? -0.35 : 0)
        c.add(belly.shell({ low, high: () => 3.62, off: 0.07, sides: 30 }), b.wear).ink(belly.edge(low, 0.09, 30, -1.2, 1.2), [3.6, 3.0, 2.4, 1.8].map((y) => belly.at(0.02, y, 0.09)))
        for (const y of [3.25, 2.75, 2.25]) c.add(plate(0.17, 0.17, [0.17, y, belly.front(0.17, y) - 0.12], { soft: 2, sides: 9 }), paint('#ffd84a'))
        c.put({ x: -0.55, y: 2.85, z: belly.front(-0.55, 2.85) - 0.09, turn: [0.05, 0.42, 0.06] }, () => c.add(slab([[-0.22, -0.2], [0.22, -0.2], [0.22, 0.14], [-0.22, 0.14]], -0.02, 0.07), deep(b.wear, 0.78)).add(slab([[-0.1, 0.05], [0.1, 0.05], [0.12, 0.3], [-0.08, 0.32]], -0.005, 0.04), WHITE))
      }
      // the shell, in two doors
      const back = egg({ w: 1.62 * broad, h: 1.8, d: 1.2, y: 2.55, z: 0.62, soft: 2.3, up: 2.1 })
      c.add(back.solid(28, 16), shell).ink(Array.from({ length: 13 }, (_, i) => back.at(Math.PI, 4.2 - i * 0.26, 0.02)))
      // and the shield that the head goes under when it rains
      const shield = egg({ w: 1.24 * broad, h: 0.46, d: 0.92, y: 3.86, z: 0.2, soft: 2.4, up: 2.1 })
      c.add(shield.solid(24, 10), shell).ink(shield.edge(() => 3.72, 0.012, 26, -1.5, 1.5))
      if (pattern === 'spots' || pattern === 'rim') for (const k of [-1, 1]) c.add(egg({ w: 0.2, h: 0.1, d: 0.2 }).solid(9, 6).map((g) => g.translate(k * 0.72 * broad, 4.22, 0)), mark)
      c.add(back.shell({ low: () => 3.72, off: 0.05, sides: 28, rows: 4 }), pattern === 'rim' ? mark : deep(shell, 0.82)).ink(back.edge(() => 3.72, 0.07, 30))
      const on = (a: number, y: number, w: number, h: number) => { const p = back.at(a, y, 0.0); c.put({ x: p[0], y: p[1], z: p[2], turn: [0, Math.PI - a, 0] }, () => c.put({ turn: [-(y - 2.62) * 0.42, 0, 0] }, () => c.add(plate(w, h, [0, 0, -0.045], { soft: 2.1, sides: 12, deep: 0.12 }), mark))) }
      if (pattern === 'spots') for (const s of [-1, 1]) for (const [a, y, r] of [[0.5, 3.35, 0.5], [1.15, 2.9, 0.42], [0.42, 2.45, 0.46], [1.05, 1.95, 0.4], [1.55, 3.4, 0.3]]) on(Math.PI + s * a, y, r, r * 1.05)
      if (pattern === 'bands') for (const y of [3.3, 2.7, 2.1]) c.add(back.shell({ low: () => y - 0.13, high: (a) => y + 0.12 + 0.07 * Math.sin(a * 7), off: 0.025, sides: 36, rows: 2 }), mark)
      if (pattern === 'halves') c.add(back.shell({ low: () => 1.0, high: (a) => 2.5 + 0.12 * Math.sin(a * 6), off: 0.025, sides: 36, rows: 5 }), mark)
      // wherever the lamp is
      if (pattern === 'plain') for (const [a, y0, y1] of [[2.15, 3.4, 2.2], [2.3, 3.2, 2.7]]) c.add(worm([back.at(a, y0, 0), back.at(a, (y0 + y1) / 2, 0.02), back.at(a, y1, 0)], [0.02, 0.07, 0.02], { sides: 6 }), pale(shell, 0.55))
      if (b.old) for (const [a, y] of [[2.4, 3.1], [3.6, 2.4]]) c.ink([back.at(a, y, 0.03), back.at(a + 0.1, y - 0.2, 0.03), back.at(a - 0.02, y - 0.34, 0.03), back.at(a + 0.1, y - 0.6, 0.03)])
    })
    const legs = [-0.55, 0.55].map((x) => b.part([x * broad, 1.35, 0], (c) => {
      c.add(worm([[0, 0.1, 0], [x * 0.35, -0.5, -0.08], [x * 0.2, -1.12, 0]], [0.32, 0.26, 0.17], { sides: 9 }), under).add(loft([[-0.62, 0.3, 0.3, -0.06, x * 0.32], [-0.5, 0.33, 0.33, -0.06, x * 0.32], [-0.42, 0.28, 0.28, -0.06, x * 0.32]], { soft: 2.2, sides: 12 }), shell)
      c.shoe([x * 0.2, -1.0, 0], 0.98, b.young ? under : b.one(['#6b4630', '#3a3a44']) === '#6b4630' ? paint('#6b4630') : paint('#3a3a44'))
    }, b.ground))
    const high = [-1, 1].map((k) => b.part([k * 1.22 * broad, 3.45, -0.15], (c) => {
      c.add(egg({ w: 0.34, h: 0.32, d: 0.34, y: 0, soft: 2.4 }).solid(12, 8).map((g) => g.translate(k * 0.06, 0, 0)), shell)
      c.add(worm([[k * 0.1, 0, 0], [k * 0.52, -0.5, 0.02], [k * 0.6, -0.92, -0.08]], [0.2, 0.19, 0.15], { sides: 9 }), under).arm([[k * 0.6, -0.95, -0.08], [k * 0.62, -1.35, -0.28], [k * 0.5, -1.7, -0.52]], 0.17, under, { side: k, size: 0.86, hand: under, fingers: 2 })
      c.add(loft([[-0.98, 0.22, 0.22, -0.08, k * 0.6], [-0.86, 0.26, 0.26, -0.08, k * 0.6], [-0.76, 0.2, 0.2, -0.07, k * 0.58]], { soft: 2.2, sides: 12 }), shell)
    }))
    const low = [-1, 1].map((k) => b.part([k * 1.02 * broad, 2.4, -0.45], (c) => { c.arm([[0, 0, 0], [k * 0.36, -0.28, -0.22], [k * 0.3, -0.36, -0.62], [k * 0.02, -0.28, -0.8]], 0.13, under, { side: k, size: 0.6, hand: under, fingers: 2 }) }))
    const head = b.part([0, 3.8, -0.62], (c) => {
      const h = egg({ w: 0.82, h: 0.6, d: 0.62, y: 0.38, z: -0.2, soft: 2.6, up: 2.4, jaw: (s) => 1 - 0.12 * s })
      c.add(h.solid(22, 12), under)
      const cap = (a: number) => 0.62 + 0.14 * Math.cos(a) ** 2
      c.add(h.shell({ low: cap, off: 0.05, sides: 28, rows: 5 }), shell).ink(h.edge(cap, 0.065, 28))
      const [w, tall] = b.young ? [0.56, 0.62] : [0.47, 0.5]
      eyes(c, h, 0.36, 0.44, w, tall, { turn: 0.34, out: 0.07, lid: 0.15, white: paint('#fff3c8'), pupil: [0.4, 0.5], soft: 2.2, skin: shell }, { color: INK, thick: 0.1, up: 0.04 })
      facets(c, h, 0.36, 0.44, w, tall, 0.34, 0.085)
      c.mouth([0.02, 0.05, h.front(0, 0.05) - 0.04], 0.5, b.one([-0.05, 0.05, 0]), { thick: 0.06, open: 0.36 })
      if (horn === 'one') c.add(worm([[0, 0.8, -0.55], [0, 1.15, -0.95], [0, 1.62, -1.05]], [0.24, 0.16, 0.03], { sides: 9, steps: 9 }), shell)
      if (horn === 'two') for (const k of [-1, 1]) c.add(worm([[k * 0.42, 0.8, -0.3], [k * 0.75, 1.15, -0.4], [k * 0.62, 1.55, -0.6]], [0.17, 0.12, 0.02], { sides: 8 }), shell)
      if (horn === 'jaws') for (const k of [-1, 1]) c.add(worm([[k * 0.52, 0.02, -0.55], [k * 0.85, 0.02, -0.95], [k * 0.68, 0.06, -1.4], [k * 0.36, 0.1, -1.5]], [0.15, 0.14, 0.11, 0.02], { sides: 8, steps: 10 }), deep(shell, 0.7)).add(worm([[k * 0.8, 0.03, -1.05], [k * 0.55, 0.06, -1.12]], [0.09, 0.02], { sides: 6, steps: 2 }), deep(shell, 0.7))
    })
    if (b.young) head.scale.setScalar(1.18)
    const horns = [-1, 1].map((k) => b.part([k * 0.46, 0.72, -0.5], (c) => { const tip: Corner = [k * 0.62, 0.5, -0.32]; c.add(worm([[0, 0, 0], [k * 0.32, 0.34, -0.16], tip], [0.07, 0.05, 0.05], { sides: 6 }), INK); for (const t of [-0.12, 0, 0.12]) c.add(egg({ w: 0.055, h: 0.16, d: 0.12, y: tip[1] + 0.08, z: tip[2] }).solid(8, 6).map((g) => g.translate(tip[0] + t, Math.abs(t) * -0.3, 0)), mark) }, head))
    b.spots.hand = { on: high[1], at: [0.5, -2.05, -0.62], wide: 0.28 }
    return (m) => {
      const q = mood(m)
      step(legs, m)
      arms(high, m)
      arms(low, m, { swing: 0.12 })
      bob(b, m, 0.07)
      head.rotation.set(q.shut * 0.22 - q.up * 0.18, Math.sin(m.time * 0.6) * 0.16, Math.sin(m.time * 0.9) * 0.03 + m.say * Math.sin(m.time * 5) * 0.05)
      head.position.y = 3.8 + q.up * 0.2 - q.low * 0.18
      feelers(horns, m)
    }
  },
}
