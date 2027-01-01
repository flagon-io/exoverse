import * as T from 'three'
import { arms, bob, mood } from './folk/kin'
import { deep, egg, hem, INK, loft, paint, type Ring, type Species, step, WHITE, worm } from './kit'

/**
 * A Pell: about as high as a table, round, violet, in boots that have walked a lot, and always with a bowl or a ladle. They ran the inns, and
 * hardly any of them are to be found, so they are in no crowd and in no book (index.ts, ONLY). The comics have the same ones: tools/film/pells.ts.
 */
export const pell: Species = {
  name: 'Pell', high: 3.9, wide: 1.1, skins: ['#a585dc'],
  make(b) {
    const [hair, wood, cream] = ['#5a3f8a', '#d8a060', '#fff6e0'].map(paint)
    b.part([0, 0, 0], (c) => {
      const dress: Ring[] = [[0.5, 0.8, 0.76], [0.56, 0.86, 0.82], [0.75, 0.88, 0.84], [1.2, 0.72, 0.68], [1.62, 0.44, 0.42], [1.7, 0.2, 0.2]]
      c.add(loft(dress, { soft: 2, sides: 24 }), b.wear).ink(hem(dress[1], { soft: 2, sides: 24 }))
      // an apron in front, and its bow behind
      c.add(loft([[0.62, 0.62, 0.3, -0.61], [1.2, 0.5, 0.28, -0.49], [1.56, 0.32, 0.2, -0.29]], { soft: 2.2, sides: 16 }), cream)
      for (const k of [-1, 1]) c.add(egg({ w: 0.24, h: 0.15, d: 0.1, y: 1.24, z: 0.76, soft: 2.2, up: 2 }).solid(10, 7).map((g) => g.translate(k * 0.24, 0, 0)), cream).add(worm([[k * 0.05, 1.2, 0.76], [k * 0.18, 0.95, 0.86], [k * 0.2, 0.7, 0.9]], [0.06, 0.09, 0.07], { sides: 6, flat: 0.5 }), cream)
      c.add(egg({ w: 0.11, h: 0.11, d: 0.11, y: 1.22, z: 0.78, soft: 2, up: 2 }).solid(8, 6), cream)
    })
    const head = b.part([0, 1.62, 0], (c) => {
      const h = egg({ w: 1.0, h: 0.84, d: 0.88, y: 0.74, soft: 2.1, up: 2.05 })
      c.add(h.solid(26, 16), b.skin)
      // hair, drawn back into a bun with a wooden spoon in it
      c.add([new T.SphereGeometry(1.03, 28, 14, 0, Math.PI * 2, 0, 1.4).scale(1, 0.86, 0.94).rotateX(0.55).translate(0, 0.78, 0.05)], hair)
      c.add(egg({ w: 0.4, h: 0.35, d: 0.4, y: 1.84, z: 0.16, soft: 2, up: 2 }).solid(16, 10), hair)
      c.add(worm([[-0.62, 2.12, 0.1], [0.1, 1.9, 0.12], [0.64, 1.74, 0.1]], [0.05, 0.05, 0.05], { sides: 7 }), wood).add([new T.SphereGeometry(0.17, 12, 8).scale(1.3, 0.8, 0.5).rotateZ(-0.3).translate(-0.76, 2.16, 0.1)], wood)
      for (const k of [-1, 1]) {
        c.add(egg({ w: 0.23, h: 0.25, d: 0.15, y: 0.78, z: 0.08, soft: 2, up: 2 }).solid(12, 8).map((g) => g.translate(k * 0.98, 0, 0)), b.skin).add(egg({ w: 0.13, h: 0.15, d: 0.1, y: 0.78, z: -0.04, soft: 2, up: 2 }).solid(10, 7).map((g) => g.translate(k * 1.03, 0, 0)), paint('#f0a0c8'))
        // large and dark, with a good deal of light in them
        c.put({ x: k * 0.38, y: 0.84, z: h.front(k * 0.38, 0.84) - 0.03, turn: [0, -k * 0.34, 0] }, () => {
          c.eye([0, 0, 0], 0.5, 0.62, { white: INK, pupil: [0, 0], lid: b.old ? 0.16 : 0.04, soft: 2, ball: 0.12 })
          c.add([new T.SphereGeometry(0.085, 10, 8).scale(1, 1.1, 0.4).translate(-0.07, 0.12, -0.13)], WHITE).add([new T.SphereGeometry(0.045, 8, 6).scale(1, 1, 0.4).translate(0.09, -0.1, -0.13)], WHITE)
        })
        c.brow([k * 0.4, 1.26, h.front(k * 0.4, 1.26) - 0.03], 0.32, 0, hair, 0.06, h)
        c.add(egg({ w: 0.17, h: 0.1, d: 0.06, y: 0.46, z: h.front(k * 0.64, 0.46) + 0.02, soft: 2, up: 2 }).solid(10, 6).map((g) => g.translate(k * 0.64, 0, 0)), paint('#f08cc0'))
      }
      c.mouth([0, 0.4, h.front(0, 0.4) - 0.02], 0.34, 0.14, { thick: 0.045, open: 0.5, on: h })
    })
    const both = [-1, 1].map((k) => b.part([k * 0.5, 1.46, -0.06], (c) => { c.arm([[0, 0, 0], [k * 0.4, -0.22, -0.16], [k * 0.36, -0.42, -0.52]], 0.15, b.wear, { side: k, size: 0.52, cuff: cream }) }))
    // boots a good deal too large
    const legs = [-1, 1].map((k) => b.part([k * 0.36, 0.62, 0], (c) => { c.add(loft([[-0.42, 0.24, 0.26], [-0.1, 0.24, 0.26], [0, 0.27, 0.29]], { soft: 2, sides: 14 }), paint('#93583f')); c.shoe([0, -0.36, -0.04], 0.92, paint('#7a4636'), deep(paint('#7a4636'), 0.6)) }, b.ground))
    b.spots.hand = { on: both[1], at: [0.34, -0.66, -0.56], wide: 0.2 }
    return (m) => {
      const q = mood(m)
      step(legs, m)
      bob(b, m, 0.07)
      arms(both, m, { out: 0.04 })
      head.rotation.set(q.shut * 0.1 - q.up * 0.08, Math.sin(m.time * 0.45) * 0.16, Math.sin(m.time * 0.7) * 0.04)
      head.position.y = 1.62 + Math.sin(m.time * 1.8) * 0.012
    }
  },
}
