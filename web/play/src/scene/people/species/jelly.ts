import * as T from 'three'
import { block, clearly, egg, hem, loft, paint, type Species, worm, hop } from './kit'

/** Dessert, with a past. Whatever it meant to give back is still in there. */
export const jelly: Species = {
  name: 'Wobbelin', high: 4.8, wide: 2, skins: ['#7adf8a', '#ff7aa8', '#ffb03a', '#8aa8ff'],
  make(b) {
    const steps: [number, number, number][] = [[0.12, 1.5, 1.5], [0.3, 1.66, 1.66], [1.3, 1.6, 1.6], [1.55, 1.36, 1.36], [1.8, 1.42, 1.42], [2.7, 1.3, 1.3], [2.95, 1.06, 1.06], [3.2, 1.1, 1.1], [3.8, 0.94, 0.94], [4.05, 0.6, 0.6]]
    const tall = b.some(0.86, 1.14)
    for (const s of steps) s[0] *= tall
    const fruit = b.one(['#d5402f', '#ffb52e', '#7a4ab8', '#8fd66a'])
    const wood = paint('#5e3727')
    // the plate it was served on, which is its shoes
    const plate = b.part([0, 0, 0], (c) => { const dish = [[0, 1.2, 1.2], [0.06, 1.9, 1.9], [0.16, 2.0, 2.0]] as [number, number, number][]; c.add(loft(dish, { soft: 2, sides: 28 }), paint('#fffdf4')).ink(hem(dish[2], { soft: 2, sides: 28 })) }, b.ground)
    const things = b.part([0, 0, 0], (c) => c.put({ size: [1, tall, 1] }, () => {
      // an umbrella, a clock, a key, and somebody's shoe
      c.put({ x: 0.5, y: 1.9, z: 0.2, turn: [0, 0, -0.5] }, () => c.add(worm([[0, -0.9, 0], [0, 0.9, 0]], [0.05, 0.05], { sides: 6 }), wood).add(loft([[0, 0.26, 0.26], [0.9, 0.05, 0.05]], { soft: 2, sides: 8 }), b.wear))
      c.put({ x: -0.6, y: 1.05, z: 0.1, turn: [0.2, 0.3, 0.3] }, () => c.add(egg({ w: 0.42, h: 0.42, d: 0.14, soft: 2, up: 2 }).solid(16, 8), paint('#fffdf4')).ink([[0, 0.24, -0.16], [0, 0, -0.16], [0.18, 0.06, -0.16]]))
      c.put({ x: 0.55, y: 0.62, z: -0.2, turn: [0.3, 0.8, 0.6] }, () => c.shoe([0, 0.1, 0], 0.7, paint('#d5402f')))
      c.put({ x: -0.3, y: 3.0, z: 0.3, turn: [0, 0.4, 0.9] }, () => c.add(block(0.12, 0.5, 0.06), paint('#ffd84a')).add(block(0.32, 0.26, 0.08, [0, 0.34, 0]), paint('#ffd84a')))
    }))
    const skin = new T.Group()
    for (const g of loft(steps, { soft: 2.2, sides: 30 })) skin.add(new T.Mesh(g, clearly(b.skin, 0.6)))
    b.body.add(skin)
    const face = b.part([0, 0, 0], (c) => {
      for (const k of [-1, 1]) c.eye([k * 0.46, 2.36 * tall, -1.4], 0.62, 0.74, { lid: 0.14 })
      c.mouth([0, 1.68 * tall, -1.46], 0.8, 0.14)
      for (const i of [1, 4, 7]) c.ink(hem(steps[i], { soft: 2.2, sides: 30 }))
      c.add(egg({ w: 0.36, h: 0.34, d: 0.36, y: 4.05 * tall + 0.25, soft: 2, up: 2 }).solid(12, 8), paint(fruit)).add(worm([[0, 4.05 * tall + 0.5, 0], [0.1, 4.05 * tall + 0.85, 0], [0.34, 4.05 * tall + 1, 0]], [0.04, 0.035, 0.03], { sides: 6 }), wood)
    })
    return (m) => {
      // plate first, and the rest arrives
      const { f, high, give } = hop(m, 0.5)
      plate.position.set(0, high * 0.3, -f)
      b.body.position.set(0, high * 0.34, -f * 0.7)
      const w = Math.sin(m.time * 3.2) * 0.02 + (give * 0.13 - high * 0.07) + m.say * Math.sin(m.time * 14) * 0.03
      for (const o of [skin, face]) o.scale.set(1 + w, 1 - w, 1 + w), (o.rotation.z = Math.sin(m.time * 2.3) * 0.02 + -m.lean * 0.06)
      things.rotation.y = Math.sin(m.time * 0.4) * 0.3
      things.position.y = Math.sin(m.time * 0.9) * 0.06
    }
  },
}
