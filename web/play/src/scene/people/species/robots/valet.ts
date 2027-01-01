import { ball, block, type Corner, deep, egg, hem, INK, loft, type Lump, pale, paint, slab, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { mood } from '@/scene/people/species/folk/kin'

/** In service since before there were houses. Eight arms, of which six know what the others do. */
export const valet: Species = {
  name: 'Valetron', high: 6.8, wide: 2.6, skins: ['#c89a48', '#b88a54', '#a8a098', '#b87a58'],
  make(b) {
    const dark = deep(b.skin, 0.62)
    const [rim, steel] = [pale(b.skin, 0.4), paint('#c2c8ce')]
    const round = { soft: 2, sides: 22 }
    const body = b.part([0, 0, 0], (c) => {
      // an urn, on claws, with a tap
      const urn = [[1.0, 0.3, 0.3], [1.12, 0.52, 0.52], [1.3, 0.44, 0.44], [1.7, 0.3, 0.3], [2.1, 0.5, 0.5], [2.7, 0.8, 0.8], [3.4, 0.86, 0.86], [3.9, 0.66, 0.66], [4.15, 0.42, 0.42], [4.3, 0.46, 0.46], [4.4, 0.3, 0.3]] as [number, number, number][]
      c.add(loft(urn, round), b.skin)
      for (const [y, r] of [[2.7, 0.815], [3.62, 0.8]]) c.add(loft([[y - 0.05, r - 0.02, r - 0.02], [y - 0.03, r + 0.04, r + 0.04], [y + 0.05, r + 0.04, r + 0.04], [y + 0.07, r - 0.02, r - 0.02]], round), rim).ink(hem([y - 0.04, r + 0.045, r + 0.045], round))
      c.add(worm([[0, 2.36, -0.6], [0, 2.36, -0.9], [0, 2.2, -0.96]], [0.075, 0.07, 0.06], { sides: 8, steps: 6 }), dark).add(worm([[-0.13, 2.52, -0.8], [0.13, 2.52, -0.8]], [0.04, 0.04], { sides: 6, steps: 2 }), rim)
      // a dress shirt, enameled, and it only cracked once
      c.add(slab([[-0.26, 2.84], [0.26, 2.84], [0.42, 3.5], [-0.42, 3.5]], -0.885, 0.1), WHITE)
      for (const y of [2.98, 3.2]) c.add(ball(0.09, 0.09, 0.05, [0, y, -0.9], 7), INK)
      for (const k of [-1, 1]) c.add(slab([[0, 3.42], [k * 0.3, 3.56], [k * 0.3, 3.27]], -0.95, 0.1), b.wear)
      if (b.old) c.ink([[0.2, 3.46, -0.895], [0.12, 3.3, -0.895], [0.22, 3.16, -0.895], [0.14, 3.0, -0.895]])
    })
    const wheels = [0, 1, 2].map((i) => { const a = i * 2.094 + 1.047; return b.part([Math.sin(a) * 0.78, 0.2, -Math.cos(a) * 0.78], (c) => { c.add(ball(0.4, 0.4, 0.26, [0, 0, 0], 12), INK); c.add(worm([[-Math.sin(a) * 0.5, 0.92, Math.cos(a) * 0.5], [0, 0.72, 0], [0, 0.16, 0]], [0.13, 0.1, 0.1], { sides: 8, steps: 8 }), dark) }, b.ground) })
    const g = egg({ w: 0.6, h: 0.56, d: 0.56, y: 0.42, soft: 2.1, up: 2.4 })
    const head = b.part([0, 4.42, 0], (c) => {
      c.add(g.solid(22, 12), b.skin)
      for (const k of [-1, 1]) {
        // two pressure gauges, and they are up today
        c.add(loft([[0, 0.29, 0.29], [0.16, 0.29, 0.29]], { soft: 2, sides: 18 }).map((o) => o.rotateX(-Math.PI / 2).translate(k * 0.27, 0.52, -0.44)), rim)
        c.eye([k * 0.27, 0.52, -0.62], 0.46, 0.46, { soft: 2, pupil: [0.36, 0.4], lid: 0.2, skin: deep(b.skin, 0.8), white: paint('#fff6dc') })
        c.brow([k * 0.27, 0.86, -0.56], 0.44, k * b.one([0.12, -0.12]), paint('#f2eee2'), 0.13)
        c.add(worm([[k * 0.02, 0.18, -0.6], [k * 0.28, 0.12, -0.62], [k * 0.52, 0.24, -0.5], [k * 0.62, 0.38, -0.44]], [0.07, 0.11, 0.07, 0.012], { sides: 8, steps: 9 }), paint('#f2eee2'))
      }
      c.mouth([0, 0.03, -0.53], 0.3, 0.05, { thick: 0.045, open: 0.4 })
      c.add(loft([[0.9, 0.3, 0.3], [1.02, 0.34, 0.34], [1.08, 0.12, 0.12], [1.3, 0.1, 0.1]], { soft: 2, sides: 14 }), dark).add(ball(0.24, 0.24, 0.24, [0, 1.36, 0], 9), rim)
    })
    // what a house needs, and in some cases what it needed in 1840
    const tools: ((c: Lump) => unknown)[] = [
      (c) => { c.add(loft([[0.0, 0.42, 0.42], [0.05, 0.56, 0.56], [0.1, 0.56, 0.56]], { soft: 2, sides: 18 }), steel).add(loft([[0.1, 0.13, 0.13], [0.3, 0.17, 0.17]], { soft: 2, sides: 12 }), WHITE) },
      (c) => { c.add(worm([[0, 0, 0], [0, 0.5, 0]], [0.04, 0.04], { sides: 6, steps: 2 }), paint('#8a5a3c')); for (let i = 0; i < 9; i++) { const a = i * 0.7; c.add(worm([[0, 0.45, 0], [Math.sin(a) * 0.24, 0.72, Math.cos(a) * 0.24], [Math.sin(a) * 0.3, 0.98, Math.cos(a) * 0.3]], [0.07, 0.11, 0.02], { sides: 6, steps: 4 }), b.wear) } },
      (c) => { c.add(worm([[0, 0.05, 0], [0, 0.35, 0]], [0.09, 0.08], { sides: 9, steps: 2 }), WHITE).add(worm([[0, 0.35, 0], [0.02, 0.5, 0], [0, 0.64, 0]], [0.055, 0.08, 0.01], { sides: 7, steps: 5 }), paint('#ffb43a')).add(loft([[0, 0.2, 0.2], [0.05, 0.24, 0.24]], { soft: 2, sides: 14 }), rim) },
      (c) => { c.add(slab([[-0.03, 0], [0.03, 0], [0.03, 0.5], [-0.03, 0.5]], -0.03, 0.06), rim); for (const k of [-1, 1]) c.add(worm(Array.from({ length: 9 }, (_, i): Corner => [k * 0.1 + Math.sin(i * 0.785) * 0.1, 0.02 + Math.cos(i * 0.785) * 0.1, 0]), [0.03, 0.03], { sides: 5, steps: 12 }), rim) },
      (c) => c.add(block(0.4, 0.52, 0.06, [0, 0.3, 0], { sides: 8 }), WHITE).ink([[-0.12, 0.42, -0.04], [0.12, 0.42, -0.04]], [[-0.12, 0.32, -0.04], [0.12, 0.32, -0.04]], [[-0.12, 0.22, -0.04], [0.04, 0.22, -0.04]]),
      (c) => c.add(loft([[0.02, 0.05, 0.05], [0.1, 0.2, 0.2], [0.26, 0.26, 0.26], [0.42, 0.12, 0.12], [0.5, 0.16, 0.16]], { soft: 2, sides: 14 }), paint('#7ab0c0')),
    ]
    const n = b.young ? 4 : 8
    const start = Math.floor(b.roll() * tools.length)
    const limbs = Array.from({ length: n }, (_, i) => {
      const k = i % 2 ? 1 : -1
      const row = Math.floor(i / 2)
      const t = n > 4 ? row / 3 : row
      // the lower ones hang, and the upper ones hold what must not be spilled
      const [y, out] = [3.62 - t * 0.7, 1.05 + Math.sin(t * 3) * 0.35]
      const end: Corner = [k * (0.62 + out * 0.8), 1.35 - t * 2.4, -0.42 + t * 0.25]
      return b.part([k * 0.74, y, 0.1 - t * 0.12], (c) => {
        c.add(ball(0.32, 0.32, 0.32, [0, 0, 0], 10), rim)
        const elbow: Corner = [k * out, -0.36 - t * 0.55, 0.16]
        c.add(worm([[0, 0, 0], elbow], [0.085, 0.075], { sides: 8, steps: 2 }), b.skin).add(ball(0.25, 0.25, 0.25, elbow, 9), dark).add(worm([elbow, end], [0.07, 0.055], { sides: 8, steps: 2 }), b.skin)
        const [x, yy, z] = end
        c.add(loft([[yy - 0.08, 0.12, 0.12, z, x], [yy + 0.02, 0.15, 0.15, z, x]], { soft: 2, sides: 10 }), WHITE)
        if (row < (n > 4 ? 3 : 1)) c.put({ x, y: yy + 0.04, z }, () => tools[(start + i) % tools.length](c))
        else c.hand([x, yy, z], 0.5, WHITE, k)
      })
    })
    b.spots.hat = { on: head, at: [0, 0.94, 0], wide: 0.42 }
    return (m) => {
      const q = mood(m)
      // creaks. Every arm has its own opinion of what comes first
      limbs.forEach((o, i) => { const k = i % 2 ? 1 : -1; const busy = Math.sin(m.time * (0.7 + (i % 3) * 0.23) + i * 1.9); o.rotation.set(busy * 0.06 + m.say * Math.max(0, Math.sin(m.time * 4 + i * 1.7)) * 0.16, 0, k * (busy * 0.07 + q.up * 0.18 - q.low * 0.15)) })
      wheels.forEach((o) => (o.rotation.y = Math.sin(m.phase * 0.5) * 0.3 * m.going))
      body.rotation.z = Math.sin(m.time * 0.8) * 0.012
      b.body.rotation.x = -0.07 * m.going
      b.body.position.y = Math.abs(Math.sin(m.phase * 2)) * 0.03 * m.going
      head.rotation.set(q.shut * 0.25 - q.up * 0.12, Math.sin(m.time * 0.6) * 0.4, m.say * Math.sin(m.time * 5) * 0.05)
      head.position.y = 4.42 + Math.max(0, q.up) * 0.2
    }
  },
}
