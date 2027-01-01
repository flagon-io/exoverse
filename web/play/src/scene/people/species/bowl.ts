import * as T from 'three'
import { ball, block, clearly, deep, egg, hem, loft, paint, plate, slab, type Species, step, WHITE, worm } from './kit'

/** A fish that goes for walks. The water comes along, and the trousers are for the others. */
export const bowl: Species = {
  name: 'Finnegan', high: 6.6, wide: 2.1, skins: ['#ff9a6a', '#ffd05c', '#d98bff', '#7ac8ff'],
  make(b) {
    const big = b.some(0.94, 1.08)
    const [round, brass] = [{ soft: 2.1, sides: 26 }, paint('#d8a84a')]
    b.part([0, 0, 0], (c) => {
      // the trousers go up to where the water begins, and that is all there is of it
      const cloth = [[1.4, 0.95, 0.85], [1.5, 1.1, 1.0], [2.1, 1.42, 1.32], [2.8, 1.6, 1.5]] as [number, number, number][]
      c.add(loft(cloth, round), b.wear)
      const ring = [[2.7, 1.62, 1.52], [2.78, 1.8, 1.7], [3.08, 1.8, 1.7], [3.16, 1.62, 1.52]] as [number, number, number][]
      c.add(loft(ring, round), brass).ink(hem(ring[1], round), hem(ring[2], round))
      for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 6.283; c.add(ball(0.17, 0.17, 0.17, [Math.sin(a) * 1.8, 2.93, -Math.cos(a) * 1.7], 7), deep(brass, 0.7)) }
      // a name tag, and a tap for when the water has to be changed
      c.add(slab([[-1.0, 2.1], [-0.28, 2.1], [-0.28, 2.52], [-1.0, 2.52]], -1.52, 0.2), WHITE).ink([[-0.9, 2.38, -1.53], [-0.4, 2.38, -1.53]], [[-0.9, 2.24, -1.53], [-0.55, 2.24, -1.53]])
      c.add(block(0.2, 0.2, 0.44, [0.6, 2.2, -1.46], { sides: 10 }), brass).add(block(0.5, 0.13, 0.13, [0.6, 2.37, -1.58], { sides: 8 }), paint('#d5402f')).add(ball(0.12, 0.2, 0.12, [0.6, 1.92, -1.64], 7), paint('#5fb4e8'))
      for (const k of [-1, 1]) c.arm([[k * 1.7, 2.9, 0], [k * 2.05, 2.55, -0.05], [k * 2.08, 2.0, -0.15], [k * 1.95, 1.7, -0.35]], 0.24, b.wear, { hand: WHITE, side: k, size: 0.92, cuff: b.trim })
      // the castle that comes with it
      c.add(block(0.7, 0.7, 0.5, [0.85, 3.4, 0.5], { soft: 7, bevel: 0.04 }), paint('#c8a8d8')).add(block(0.34, 0.6, 0.34, [0.5, 3.75, 0.5], { soft: 7, bevel: 0.04 }), paint('#b48cc8')).add(loft([[4.02, 0.26, 0.26, 0.5, 0.5], [4.45, 0.02, 0.02, 0.5, 0.5]], { soft: 4, sides: 8 }), paint('#d5402f'))
      for (const [x, z, h, t] of [[-0.9, 0.5, 1.5, 0.2], [-0.6, 0.75, 1.0, -0.2]]) c.add(worm([[x, 3.1, z], [x + t, 3.1 + h * 0.5, z], [x - t * 0.4, 3.1 + h, z]], [0.1, 0.16, 0.03], { sides: 6, flat: 0.4 }), paint('#4f9a5a'))
      c.add(loft([[2.9, 1.6, 1.5], [3.12, 1.55, 1.45]], round), paint('#f0d9a0'))
    })
    const fish = b.part([-0.1, 4.75, -0.2], (c) => {
      c.add(egg({ w: 0.62, h: 0.6, d: 0.66, soft: 2.4, up: 2.4 }).solid(20, 12), b.skin)
      for (const k of [-1, 1]) c.eye([k * 0.33, 0.16, -0.55], 0.5, 0.56, { lid: 0.3, tilt: k * 0.08 }).add(slab([[0.5, 0.02], [1.02, 0.25], [1.0, -0.38], [0.52, -0.22]].map(([x, y]): [number, number] => [x * k, y]), -0.05, 0.08), b.dark)
      // lips. It has opinions
      c.add(ball(0.5, 0.17, 0.26, [0, -0.2, -0.62], 12), b.dark).add(ball(0.42, 0.16, 0.24, [0, -0.33, -0.6], 12), b.dark)
      c.put({ turn: [0, Math.PI / 2, 0] }, () => c.add(slab([[-0.42, 0.45], [-0.15, 0.98], [0.02, 0.72], [0.2, 0.98], [0.34, 0.66], [0.52, 0.76], [0.5, 0.3]].map(([x, y]): [number, number] => [-x, y]), -0.05, 0.1), b.dark).add(slab([[0.5, 0], [1.05, 0.42], [0.92, 0], [1.05, -0.42]].map(([x, y]): [number, number] => [-x, y]), -0.05, 0.1), b.dark))
    })
    const glass = new T.Mesh(new T.SphereGeometry(1.95 * big, 28, 20).translate(0, 4.62, 0), clearly('#bfefff', 0.26))
    const shine = new T.Mesh(plate(0.2, 0.9, [0, 0, 0], { soft: 2.2 })[1].rotateZ(-0.5).translate(-1.15, 5.5, -1.36), clearly('#ffffff', 0.8))
    const bubbles = [0, 1, 2].map((i) => { const o = new T.Mesh(new T.SphereGeometry(0.06 + i * 0.03, 8, 6), clearly('#ffffff', 0.7)); b.body.add(o); return o })
    b.body.add(glass, shine)
    const legs = [-0.55, 0.55].map((x) => b.part([x, 1.75, 0], (c) => { c.add(loft([[-1.35, 0.4, 0.42], [-1.0, 0.36, 0.38], [0, 0.44, 0.44]], { sides: 16 }), b.wear); c.shoe([0, -1.32, 0], 1.2, WHITE, b.trim) }, b.ground))
    b.spots = { hat: { on: b.body, at: [0, 4.62 + 1.8 * big, 0], wide: 0.7 }, hand: { on: b.body, at: [1.95, 1.15, -0.5], wide: 0.3 } }
    return (m) => {
      step(legs, m)
      b.body.position.y = m.ride
      b.body.rotation.z = -m.lean * 0.06
      fish.position.set(-0.1 + Math.sin(m.time * 0.6) * 0.2, 4.75 + Math.sin(m.time * 1.3) * 0.12, -0.2)
      fish.rotation.set(0, Math.sin(m.time * 0.7) * 0.25, -Math.sin(m.phase) * 0.14 * m.going + Math.sin(m.time * 1.1) * 0.05)
      bubbles.forEach((o, i) => { const k = (m.time * 0.35 + i / 3) % 1; o.position.set(0.55 + Math.sin(m.time * 2 + i) * 0.08, 4.4 + k * 1.7, -0.5); o.visible = k < 0.92 })
    }
  },
}
