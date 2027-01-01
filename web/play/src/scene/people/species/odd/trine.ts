import { type Corner, deep, egg, hem, loft, pale, paint, type Species, worm, step } from '@/scene/people/species/kit'
import { THIRDS } from '@/scene/people/species/gait'
import { crease, stare, teeth, upon } from '@/scene/people/species/figure'
import { mood } from '@/scene/people/species/folk/kin'

/** Three legs, three arms, three faces, and a majority. Whoever is at the front does the talking, and is outvoted. */
export const trine: Species = {
  name: 'Trivet', high: 9, wide: 2.4, skins: ['#a4dce0', '#98d4dc', '#b0e0dc', '#a0d0e0'],
  cloths: ['#e8e2d0', '#dcd8cc', '#ece4d8'],
  make(b) {
    const s = b.young ? 0.8 : 1
    const third = Math.PI * 2 / 3
    const hip = 4.3 * s
    const paints = ['#3f7a8a', '#d8a83a', '#a84060'].map(paint)
    b.part([0, 0, 0], (c) => {
      // a robe for all, and for each a sash
      const robe = [[hip - 0.5, 0.74, 0.74], [hip - 0.42, 0.78, 0.78], [hip + 0.4, 0.56, 0.56], [hip + 1.5, 0.52, 0.52], [hip + 2.1, 0.62, 0.62], [hip + 2.45, 0.4, 0.4], [hip + 2.6, 0.2, 0.2]].map(([y, w, d]) => [y, w * s, d * s]) as [number, number, number][]
      c.add(loft(robe, { soft: 2, sides: 27 }), b.wear).ink(hem(robe[1], { soft: 2, sides: 27 }))
      for (let i = 0; i < 3; i++) c.put({ turn: [0, i * third, 0] }, () => c.add(worm([[0.1 * s, hip + 2.3, -0.5 * s], [0.02, hip + 1.5, -0.55 * s], [-0.04, hip + 0.4, -0.6 * s], [-0.02, hip - 0.36, -0.8 * s]], [0.1, 0.11, 0.13, 0.15], { sides: 7, steps: 12, flat: 0.4 }), paints[i]).ink([[0.33, hip + 2.2, -0.5 * s], [0.42, hip + 1.2, -0.36 * s], [0.5, hip + 0.1, -0.46 * s]]))
      c.add(loft([[hip + 2.4, 0.24, 0.24], [hip + 3.0, 0.2, 0.2]], { soft: 2, sides: 12 }), deep(b.skin, 0.86))
    })
    const legs = [0, 1, 2].map((i) => b.part([0, hip, 0], (c) => c.put({ turn: [0, i * third + Math.PI, 0] }, () => {
      // one behind, two in front. It is not known which one leads
      const l = hip
      c.add(worm([[0, 0, -0.34 * s], [0, -l * 0.42, -1.5 * s], [0, -l * 0.7, -1.32 * s], [0, -l + 0.12, -1.62 * s]], [0.25 * s, 0.17 * s, 0.12 * s, 0.13 * s], { sides: 10, steps: 18 }), b.skin)
      c.sole([0, -l + 0.2, -1.62 * s], (c) => c.add(loft([[-l, 0.3 * s, 0.42 * s, -1.74 * s], [-l + 0.12, 0.28 * s, 0.4 * s, -1.74 * s], [-l + 0.3, 0.16 * s, 0.2 * s, -1.62 * s]], { soft: 2.3, sides: 14 }), paints[i]))
      c.add(loft([[-l * 0.42 - 0.14, 0.21 * s, 0.21 * s, -1.46 * s], [-l * 0.42 + 0.14, 0.21 * s, 0.21 * s, -1.42 * s]], { soft: 2, sides: 12 }), paints[i])
    }), b.ground))
    const hands = [0, 1, 2].map((i) => b.part([0, hip + 2.05 * s, 0], (c) => c.put({ turn: [0, i * third + Math.PI, 0] }, () => c.arm([[0, 0.06, -0.42 * s], [0, -0.35, -1.25 * s], [0, -1.25, -1.45 * s], [0, -1.75, -1.75 * s]], 0.15 * s, b.wear, { side: 1, size: 0.72 * s, cuff: paints[i] }))))
    const h = egg({ w: 0.74, d: 0.74, h: 0.82, y: 0.82, soft: 2, up: 2.4 })
    const feelings = b.one([[0.12, -0.14, 0.02], [-0.12, 0.12, -0.04], [0.02, 0.14, -0.14]])
    const hair = b.old ? paint('#efe9de') : paint('#3a2a34')
    const head = b.part([0, hip + 2.72 * s, 0], (c) => {
      c.add(h.solid(27, 14), b.skin)
      for (let i = 0; i < 3; i++) c.put({ turn: [0, i * third, 0] }, () => {
        stare(c, h, { x: 0.215, y: 1.0, r: 0.205, brow: { color: hair, w: 0.34, thick: 0.09, up: 0.05, tilt: feelings[i] } })
        c.add(worm([upon(h, 0, 0.92, -0.03), upon(h, 0.01, 0.72, 0.13), upon(h, 0.02, 0.62, 0.07)], [0.05, 0.09, 0.08], { sides: 8, steps: 6 }), deep(b.skin, 0.88))
        c.mouth([0, 0.36, 0], 0.42, feelings[i], { thick: 0.05, open: i ? 0.12 : 0.42, on: h })
        for (const k of [-1, 1]) crease(c, h, [[k * 0.34, 0.74], [k * 0.23, 0.69], [k * 0.12, 0.73]])
        if (i === 1) teeth(c, h, [[0.06, 0.37, 0.07, -0.09]])
        if (b.old || (i === 2 && !b.young)) c.add(worm([[0, 0.12, -0.66], [0.03, -0.25, -0.8], [0, -0.65, -0.72]], [0.14, 0.12, 0.01], { sides: 7, steps: 7 }), hair)
      })
      // one crown, taken in turns
      const top = (a: number) => 1.4 + 0.1 * Math.cos(a * 3)
      c.add(h.shell({ low: top, off: 0.05, sides: 42, rows: 5 }), hair).ink(h.edge(top, 0.065, 48))
      for (let i = 0; i < 3; i++) { const a = i * third + third / 2; const p = (r: number, y: number): Corner => [Math.sin(a) * r, y, -Math.cos(a) * r]; c.add(worm([p(0.5, 1.5), p(0.78, 1.72), p(0.86, 2.06), p(0.66, 2.24)], [0.14, 0.11, 0.08, 0.02], { sides: 8, steps: 10 }), pale(b.skin, 0.4)) }
    })
    if (b.young) head.scale.setScalar(0.9)
    return (m) => {
      const q = mood(m)
      // each leg in its own time, a third of a step behind the last one
      step(legs, m, { late: THIRDS })
      b.body.position.y = m.ride + Math.sin(m.time * 1.6) * 0.02
      b.body.rotation.z = -m.lean * 0.03
      hands.forEach((o, i) => { const a = i * third; const lift = m.say * Math.max(0, Math.sin(m.time * 2.2 + i * 2.1)) * 0.5 + Math.sin(m.time * 1.3 + i) * 0.03 + q.up * 0.1; o.rotation.set(-Math.cos(a) * -lift * -1 + Math.sin(m.phase + i) * 0.1 * m.going, 0, Math.sin(a) * lift) })
      // when the vote goes the other way
      const turn = Math.sin(m.time * 0.33) * 0.22 * (1 - m.say)
      head.rotation.set(0, turn, Math.sin(m.time * 0.9) * 0.03 + m.say * Math.sin(m.time * 5) * 0.03)
    }
  },
}
