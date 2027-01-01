import { block, deep, hem, INK, loft, paint, plate, type Species, worm } from './kit'

/** Born round. It carries its face along in front, the right way up, and is proud of that. */
export const wheel: Species = {
  name: 'Trundle', high: 4.6, wide: 1.5, skins: ['#4a4a5e', '#8a4a5a', '#4a7a6a', '#c8803a'],
  make(b) {
    const r = 2.1
    const [spokes, treads, hub] = [b.one([5, 3, 8]), b.one([14, 10, 20]), b.one([0.62, 0.5, 0.72])]
    const round = { soft: 2, sides: 28 }
    const ring = b.part([0, r, 0], (c) => {
      const tire = [[-0.62, r * 0.78, r * 0.78], [-0.5, r * 0.96, r * 0.96], [-0.28, r, r], [0.28, r, r], [0.5, r * 0.96, r * 0.96], [0.62, r * 0.78, r * 0.78]] as [number, number, number][]
      c.put({ turn: [0, 0, Math.PI / 2] }, () => c.add(loft(tire, round), b.skin).ink(hem(tire[1], round), hem(tire[4], round)).add(loft([[-0.66, r * hub, r * hub], [0.66, r * hub, r * hub]], round), b.wear))
      for (let i = 0; i < treads; i++) { const a = (i / treads) * 6.283; c.put({ turn: [a, 0, 0] }, () => c.add(block(0.95, 0.14, 0.34, [0, r + 0.02, 0], { bevel: 0.04, soft: 5, sides: 10 }), deep(b.skin, 0.7))) }
      for (const k of [-1, 1]) for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 6.283; c.put({ x: k * 0.66, y: Math.cos(a) * 0.98, z: Math.sin(a) * 0.98, turn: [0, -k * Math.PI / 2, 0] }, () => c.add(plate(0.22, 0.22, [0, 0, -0.03], { soft: 2, sides: 8 }), INK)) }
    })
    // the face hangs before it, on an axle, like the lamp of a bicycle
    const face = b.part([0, r, 0], (c) => {
      for (const k of [-1, 1]) c.add(worm([[k * 0.6, 0, 0], [k * 1.0, 0, -0.2], [k * 1.05, 0.05, -1.4], [k * 0.7, 0.1, -2.42]], [0.14, 0.14, 0.13, 0.13], { sides: 8 }), b.trim)
      c.add(loft([[-0.62, 0.6, 0.2, -2.5], [-0.5, 0.8, 0.26, -2.5], [0.6, 0.94, 0.28, -2.5], [0.84, 0.76, 0.22, -2.5]], { soft: 3.4, sides: 22 }), b.wear)
      for (const k of [-1, 1]) c.eye([k * 0.4, 0.28, -2.8], 0.6, 0.72, { lid: k > 0 ? 0.2 : 0.34, skin: deep(b.wear, 0.8) })
      c.mouth([0, -0.3, -2.79], 0.7, 0.12)
      c.add(plate(0.5, 0.3, [0, -0.88, -2.6], { soft: 5 }), paint('#ffd84a')).ink([[-0.16, -0.88, -2.61], [0.16, -0.88, -2.61]])
    })
    b.spots.hat = { on: face, at: [0, 0.86, -2.5], wide: 0.6 }
    return (m) => {
      ring.rotation.x -= (m.seconds * m.pace) / r
      face.rotation.set(Math.sin(m.time * 0.9) * 0.05 + m.going * 0.08, 0, Math.sin(m.time * 0.7) * 0.05)
      face.position.y = r + m.say * Math.abs(Math.sin(m.time * 8)) * 0.07
      b.body.rotation.z = Math.sin(m.phase) * 0.09 * m.going
    }
  },
}
