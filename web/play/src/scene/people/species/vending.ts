import { block, deep, INK, paint, plate, type Species, step, WHITE, worm } from './kit'

/** Correct change only. What it sells it also eats, so it runs out of things. */
export const vending: Species = {
  name: 'Vendroid', high: 6.4, wide: 1.8, skins: ['#e8544a', '#4a9ad0', '#f0b03a', '#6ab88a'],
  make(b) {
    const goods = ['#ffd84a', '#35b8ae', '#ff8a4a', '#d98bff', '#8fd66a', '#fffdf4']
    const box = b.part([0, 0, 0], (c) => {
      c.add(block(2.7, 5, 1.8, [0, 3.7, 0], { bevel: 0.2, soft: 7, sides: 24 }), b.skin).add(block(2.76, 0.34, 1.86, [0, 1.3, 0], { bevel: 0.08, soft: 7 }), b.dark)
      // eyes behind the glass, on the top shelf
      c.add(plate(1.9, 2.5, [-0.25, 4.4, -0.93], { soft: 7 }), INK)
      for (const x of [-0.68, 0.18]) c.eye([x, 5.0, -0.98], 0.7, 0.8, { lid: 0.32, soft: 3.4, skin: b.dark })
      for (const [j, y] of [4.02, 3.48].entries()) { c.add(plate(1.8, 0.07, [-0.25, y - 0.24, -0.96], { soft: 6 }), WHITE); for (let i = 0; i < 5; i++) if (b.roll() > 0.3) c.add(plate(0.27, 0.36, [-0.95 + i * 0.35, y, -0.97], { soft: j ? 2.6 : 5 }), paint(b.one(goods))) }
      c.add(plate(0.4, 0.9, [1.0, 4.9, -0.93], { soft: 5 }), WHITE)
      for (let i = 0; i < 6; i++) c.add(plate(0.1, 0.1, [0.91 + (i % 2) * 0.18, 5.18 - Math.floor(i / 2) * 0.26, -0.96], { soft: 4, sides: 8 }), i === 3 ? paint('#d5402f') : INK)
      c.add(plate(0.09, 0.36, [1.0, 4.05, -0.94], { soft: 4 }), INK)
      // and the flap at the bottom, which is the mouth
      c.add(plate(1.7, 0.72, [-0.15, 2.3, -0.94], { soft: 5 }), b.dark).mouth([-0.15, 2.32, -0.98], 1.2, b.one([0.05, -0.05]), { open: 0.36 })
      c.add(block(2.4, 0.5, 0.3, [0, 5.95, -0.86], { bevel: 0.08, soft: 6 }), b.wear)
      for (const x of [-0.75, -0.25, 0.25, 0.75]) c.add(plate(0.26, 0.22, [x, 5.95, -1.04], { soft: 3 }), WHITE)
      for (const k of [-1, 1]) c.arm([[k * 1.32, 4.1, 0], [k * 1.72, 3.5, 0], [k * 1.72, 2.9, -0.2]], 0.15, deep(b.skin, 0.6), { side: k, size: 0.9, hand: WHITE })
      c.add(worm([[1.0, 1.6, 0.9], [1.3, 0.9, 1.5], [0.8, 0.12, 1.9], [0.2, 0.1, 2.6]], [0.07, 0.07], { sides: 6 }), INK).add(block(0.3, 0.24, 0.4, [0.1, 0.14, 2.8]), WHITE)
    })
    const legs = [-0.7, 0.7].map((x) => b.part([x, 1.15, 0], (c) => { c.add(block(0.42, 0.9, 0.42, [0, -0.3, 0]), INK); c.shoe([0, -0.7, 0], 1.2, b.wear, b.trim) }, b.ground))
    b.spots = { hat: { on: box, at: [0.3, 6.2, 0], wide: 0.7 }, hand: { on: box, at: [1.72, 2.35, -0.3], wide: 0.3 } }
    return (m) => {
      step(legs, m)
      b.body.rotation.z = -m.lean * 0.08
      b.body.position.y = m.ride + Math.abs(Math.sin(m.time * 16)) * 0.03 * m.say
    }
  },
}
