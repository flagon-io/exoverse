import { block, deep, egg, hem, INK, loft, paint, plate, slab, type Species, WHITE, worm } from './kit'

/** It brought its home, and there is mail. */
export const snail: Species = {
  name: 'Helixan', high: 5.2, wide: 2.2, skins: ['#e8c07a', '#a8c98a', '#e89a8a', '#b8a8d8'],
  make(b) {
    const foot = b.part([0, 0, 0], (c) => {
      c.add(loft([[0, 0.7, 2.3, 0.4], [0.1, 0.86, 2.5, 0.4], [0.34, 0.74, 2.2, 0.35], [0.6, 0.5, 1.5, 0.3]], { soft: 2.3, sides: 26 }), b.skin)
      c.add(worm([[0, 0.45, 0.4], [0, 0.6, -0.9], [0, 1.4, -1.6], [0, 2.4, -1.65]], [0.6, 0.62, 0.52, 0.5], { sides: 14 }), b.skin)
      for (const z of [-1.2, -0.4, 0.5, 1.4, 2.2]) for (const k of [-1, 1]) c.ink([[k * 0.84, 0.18, z], [k * 0.7, 0.36, z + 0.05]])
    })
    // two rooms, a door and a chimney, on a slope
    const house = b.part([0, 0.55, 0.9], (c) => {
      const [wall, roof] = [paint(b.one(['#f6ead0', '#cfe0f0', '#f0c8b8', '#d8e8c0', '#ffd98a'])), b.wear]
      c.put({ turn: [0.08, 0, 0] }, () => {
        c.add(block(1.7, 1.7, 2.1, [0, 0.85, 0], { bevel: 0.12, soft: 6 }), wall)
        for (const k of [-1, 1]) c.add(slab([[k * 1.2, 1.5], [k * 1.2, 1.72], [0, 3.0], [0, 2.74]], -1.35, 2.7), roof).ink([[k * 1.2, 1.5, -1.36], [k * 1.2, 1.72, -1.36], [0, 3, -1.36]], [[k * 1.2, 1.72, 1.36], [0, 3, 1.36], [0, 3, -1.36]], [[k * 1.21, 1.72, -1.36], [k * 1.21, 1.72, 1.36]])
        c.add(slab([[-0.85, 1.6], [0.85, 1.6], [0, 2.76]], -1.04, 2.08), wall)
        c.add(block(0.42, 0.9, 0.42, [0.55, 2.75, 0.6], { bevel: 0.05, soft: 6 }), deep(roof, 0.7)).add(block(0.54, 0.16, 0.54, [0.55, 3.2, 0.6], { bevel: 0.04 }), WHITE)
        for (const k of [-1, 1]) c.put({ x: k * 0.86, y: 0.98, turn: [0, -k * Math.PI / 2, 0] }, () => c.add(plate(0.72, 0.72, [0, 0, -0.03], { soft: 6 }), WHITE).add(plate(0.54, 0.54, [0, 0, -0.05], { soft: 6 }), paint('#ffd86a')).ink([[-0.27, 0, -0.06], [0.27, 0, -0.06]], [[0, -0.27, -0.06], [0, 0.27, -0.06]]))
        c.put({ z: 1.06, turn: [0, Math.PI, 0] }, () => c.add(plate(0.62, 1.1, [0, 0.6, -0.04], { soft: 5 }), b.trim).add(plate(0.1, 0.1, [0.2, 0.58, -0.07], { soft: 2, sides: 8 }), paint('#ffd86a')))
        c.add(block(0.1, 0.7, 0.1, [1.02, 1.1, -0.9]), INK).add(block(0.34, 0.3, 0.56, [1.05, 1.52, -0.95]), paint('#d5402f')).add(block(0.3, 0.04, 0.4, [1.05, 1.58, -1.25]), WHITE)
      })
    })
    const head = b.part([0, 2.3, -1.65], (c) => {
      c.add(egg({ w: 0.66, h: 0.58, d: 0.58, y: 0.2, soft: 2.7, up: 2.6 }).solid(20, 12), b.skin)
      c.mouth([0, 0.0, -0.56], 0.5, b.one([-0.08, 0.1]))
      const up = b.some(0.7, 1.1)
      for (const k of [-1, 1]) {
        c.add(worm([[k * 0.3, 0.6, 0], [k * 0.42, 0.6 + up * 0.6, -0.04], [k * 0.44, 0.7 + up, -0.06]], [0.13, 0.1, 0.12], { sides: 8 }), b.skin)
        c.add(egg({ w: 0.36, h: 0.38, d: 0.26, y: 0.95 + up, z: 0.02, soft: 2.3, up: 2.3 }).solid(14, 8).map((g) => g.translate(k * 0.44, 0, 0)), b.skin).eye([k * 0.44, 0.96 + up, -0.27], 0.52, 0.56, { lid: 0.24, soft: 2.2 })
      }
      const tie = [[-0.36, 0.54, 0.5], [-0.3, 0.62, 0.58], [-0.12, 0.6, 0.56], [-0.08, 0.5, 0.48]] as [number, number, number][]
      c.add(loft(tie, { soft: 2.3 }), b.wear).ink(hem(tie[1], { soft: 2.3 }))
    })
    b.spots.given = { hat: { on: head, at: [0, 0.74, 0.05], wide: 0.34 }, hand: { on: head, at: [0, -0.02, -0.72], wide: 0.3 } }
    return (m) => {
      const slide = Math.sin(m.phase * 2) * m.going
      foot.scale.set(1 - slide * 0.04, 1, 1 + slide * 0.07)
      house.rotation.set(slide * 0.05, 0, Math.sin(m.time * 0.9) * 0.02 + -m.lean * 0.03)
      head.position.z = -1.65 - slide * 0.16
      head.rotation.set(0, Math.sin(m.time * 0.5) * 0.25, Math.sin(m.time * 0.8) * 0.05)
    }
  },
}
