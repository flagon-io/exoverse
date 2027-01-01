import { ball, deep, egg, hem, INK, loft, paint, slab, type Species, step, WHITE, worm } from './kit'

/** The large one is asleep. The small one, in the beak, does the talking and is the boss. */
export const bird: Species = {
  name: 'Roostrel', high: 6, wide: 1.4, skins: ['#8a9ab8', '#a89ac8', '#c87a8a', '#5a8a7a'],
  make(b) {
    const bill = paint(b.one(['#ffb03a', '#e87a4a', '#ffd86a']))
    const long = b.some(0.9, 1.5)
    b.part([0, 0, 0], (c) => {
      const h = egg({ w: 1.12, h: 1.25, d: 1.3, y: 2.9, z: 0.15, soft: 2.5, up: 2.4 })
      c.add(h.solid(24, 14), b.skin)
      // a waistcoat, buttoned wrong
      const low = (a: number) => 2.05 + 0.3 * Math.min(1, Math.abs(Math.sin(a / 2)) * 1.4)
      c.add(h.shell({ low, high: () => 3.72, off: 0.07, sides: 30 }), b.wear).ink(h.edge(low, 0.085, 36), h.edge(() => 3.72, 0.085, 30), [3.66, 3.2, 2.7, 2.1].map((y) => h.at(0.04, y, 0.09)))
      for (const y of [3.4, 2.95, 2.5]) c.add(ball(0.15, 0.15, 0.08, h.at(0.16, y, 0.09), 8), paint('#ffd86a'))
      for (const k of [-1, 1]) c.add(worm([[k * 1.0, 3.5, 0], [k * 1.32, 2.9, 0.35], [k * 1.2, 2.1, 1.0], [k * 0.9, 1.75, 1.6]], [0.24, 0.52, 0.42, 0.03], { sides: 9, flat: 0.45 }), b.dark)
      for (const t of [-0.3, 0, 0.3]) c.add(worm([[t * 0.6, 2.7, 1.2], [t * 1.6, 2.6, 1.9], [t * 2.4, 2.8, 2.4]], [0.2, 0.24, 0.05], { sides: 7, flat: 0.5 }), deep(b.skin, 0.6))
      // the folder under one wing
      c.put({ x: -1.45, y: 2.7, turn: [0.1, Math.PI / 2, 0] }, () => c.add(slab([[-0.62, -0.42], [0.62, -0.42], [0.62, 0.42], [-0.62, 0.42]], -0.05, 0.1), paint('#f2d9a0')).add(slab([[-0.52, -0.36], [0.68, -0.36], [0.68, 0.36], [-0.52, 0.36]], 0, 0.03), WHITE))
    })
    const head = b.part([0, 3.9, -0.35], (c) => {
      c.add(worm([[0, -0.3, 0.3], [0, 0.5, 0], [0, 1.1, -0.05]], [0.62, 0.42, 0.44], { sides: 14 }), b.skin)
      c.add(egg({ w: 0.68, h: 0.62, d: 0.66, y: 1.35, z: -0.1, soft: 2.6 }).solid(20, 12), b.skin)
      // the beak is a desk, and somebody is in
      c.add(worm([[0, 1.5, -0.4], [0, 1.94, -0.75 - long * 0.4], [0, 1.96, -1.0 - long * 0.7], [0, 1.6, -1.2 - long]], [0.4, 0.5, 0.36, 0.05], { sides: 12, flat: 0.55 }), bill)
      for (const k of [-1, 1]) c.eye([k * 0.42, 1.72, -0.66], 0.44, 0.4, { lid: 0.86, soft: 2.2 })
      for (const t of [-0.2, 0.05, 0.3]) c.add(worm([[0, 1.85, t], [0, 2.3, t + 0.2], [0.05, 2.4, t + 0.5]], [0.13, 0.12, 0.02], { sides: 6 }), b.dark)
      const collar = [[0.0, 0.6, 0.58], [0.05, 0.66, 0.62], [0.24, 0.56, 0.52]] as [number, number, number][]
      c.add(loft(collar, { soft: 2.2 }), WHITE).ink(hem(collar[1], { soft: 2.2 })).add(slab([[-0.12, 0.1], [0.12, 0.1], [0.24, -0.9], [0, -1.12], [-0.24, -0.9]], -1.0, 0.1), b.trim)
    })
    const jaw = b.part([0, 1.05, -0.4], (c) => {
      c.add(worm([[0, 0, 0], [0, -0.28, -0.35 - long * 0.4], [0, -0.22, -0.6 - long * 0.7], [0, -0.05, -0.75 - long * 0.95]], [0.42, 0.52, 0.42, 0.06], { sides: 12, flat: 0.5 }), deep(bill, 0.8))
      c.add(egg({ w: 0.44, h: 0.5, d: 0.4, y: 0.24, z: -0.72, soft: 2.5 }).solid(18, 12), b.trim)
      for (const k of [-1, 1]) c.eye([k * 0.19, 0.36, -1.12], 0.31, 0.36, { lid: 0.12, skin: b.trim }).brow([k * 0.2, 0.62, -1.1], 0.3, -k * 0.05, INK, 0.07)
      c.mouth([0, 0.07, -1.13], 0.26, -0.08, { thick: 0.045 })
    }, head)
    const legs = [-0.42, 0.42].map((x) => b.part([x, 1.9, 0.2], (c) => { c.add(worm([[0, 0, 0], [0, -0.8, 0.2], [0, -1.78, -0.05]], [0.18, 0.1, 0.1], { sides: 8 }), bill); c.sole([0, -1.76, -0.03], (c) => { for (const f of [-0.3, 0, 0.3]) c.add(worm([[0, -1.76, 0], [f * 0.7, -1.82, -0.35], [f * 1.2, -1.83, -0.66]], [0.09, 0.08, 0.05], { sides: 6 }), bill) }) }, b.ground))
    b.spots.hat = { on: head, at: [0, 1.92, -0.05], wide: 0.46 }
    return (m) => {
      step(legs, m)
      // the head stays where it was, and then it doesn't
      const k = (m.phase / Math.PI) % 1
      head.position.z = -0.35 + (k < 0.7 ? k * 0.5 : 0.35 * (1 - (k - 0.7) / 0.3)) * m.going * 0.9
      head.rotation.set(0, Math.sin(Math.floor(m.time * 0.8) * 2.4) * 0.35 * (1 - m.going), Math.sin(Math.floor(m.time * 0.5) * 1.7) * 0.12)
      jaw.rotation.x = Math.sin(m.time * 1.1) * 0.03 - m.say * Math.abs(Math.sin(m.time * 9)) * 0.12
      b.body.position.y = m.ride
      b.body.rotation.z = -m.lean * 0.07
    }
  },
}
