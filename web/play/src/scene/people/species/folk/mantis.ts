import { type Corner, deep, egg, hem, INK, loft, pale, paint, type Ring, slab, type Species, worm, step } from '@/scene/people/species/kit'
import { AROUND } from '@/scene/people/species/gait'
import { arms, bob, eyes, facets, feelers, leg, mood } from './kin'

/** Four legs to stand on for hours, two arms folded for politeness, and two small ones that do the work. */
export const mantis: Species = {
  name: 'Ansellid', high: 7.3, wide: 1.5, skins: ['#7fb84a', '#b9c06a', '#c9a878', '#e59ab4', '#5f9a78', '#e6d6c0'],
  cloths: ['#8a2f4a', '#2a3f6a', '#e8b23a', '#3a2f4a', '#c9542f'], things: ['book', 'umbrella', 'watch', 'case', 'mug'],
  make(b) {
    const him = b.kind === 'husband'
    const [thin, bend] = [him ? 0.84 : 1, b.old ? -0.35 : 0]
    const rings = b.old ? 3 : b.young ? 0 : 1 + Math.floor(b.roll() * 3)
    b.part([0, 0, 0], (c) => {
      // up from the hips and a little back, the way one listens
      const chest: Corner[] = [[0, 3.1, 0.25], [0, 4.2, 0.12], [0, 5.3, -0.05 + bend * 0.5], [0, 5.95, -0.2 + bend]]
      c.add(worm(chest, [0.5 * thin, 0.42 * thin, 0.4 * thin, 0.24], { sides: 12, steps: 14 }), b.skin)
      // the back end, in segments, under wings that are out of use
      const tail = (t: number): Corner => [0, 3.2 - t * 1.15 + 0.2 * Math.sin(t * 3), 0.3 + t * 2.3]
      c.add(worm([0, 0.35, 0.7, 1].map(tail), [0.48, 0.62 * thin, 0.5 * thin, 0.12], { sides: 12, steps: 14 }), b.light)
      for (const t of [0.35, 0.52, 0.68, 0.83]) { const [, y, z] = tail(t); const r = (0.66 - Math.abs(t - 0.4) * 0.6) * thin; c.ink(Array.from({ length: 9 }, (_, i): Corner => { const a = (i / 8) * Math.PI - Math.PI / 2; return [Math.sin(a) * r, y - Math.cos(a) * r * 0.92, z - Math.cos(a) * r * 0.45] })) }
      if (!b.young) for (const k of [-1, 1]) c.put({ x: k * 0.3, y: 3.75, z: 0.35, turn: [-1.02, k * 0.18, k * 0.34] }, () => {
        const wing: [number, number][] = [[-0.12, 0.1], [0.28, 0.12], [0.44, -0.8], [0.4, -2.0], [0.12, -2.75], [-0.1, -2.1]]
        const p = wing.map(([x, y]): [number, number] => [x * k, y])
        c.add(slab(k > 0 ? p : p.toReversed(), -0.04, 0.09), b.dark).ink([[0, 0.05, 0.06], [k * 0.12, -1.2, 0.06], [k * 0.1, -2.6, 0.06]])
      })
      if (b.young) return
      // what one wears in office: long in front, and closed up to the chin
      const robe: Ring[] = [[2.35, 0.78 * thin, 0.62, 0.12], [2.42, 0.8 * thin, 0.64, 0.12], [3.3, 0.6 * thin, 0.54, 0.2], [4.3, 0.5 * thin, 0.49, 0.1], [5.1, 0.47 * thin, 0.46, -0.01 + bend * 0.4], [5.45, 0.33, 0.34, -0.08 + bend * 0.6]]
      c.add(loft(robe, { soft: 2.3, sides: 20, open: true }), b.wear).ink(hem(robe[1], { soft: 2.3 }), hem(robe[4], { soft: 2.3 }).slice(4, 15))
      c.add(slab([[-0.17, 5.05], [-0.24, 2.0], [0.24, 2.0], [0.17, 5.05]], -0.62, 0.16), b.trim).ink([[-0.24, 2.0, -0.63], [0.24, 2.0, -0.63]])
      for (const [i, y] of [2.3, 2.6, 2.9].entries()) if (i < rings) c.add(slab([[-0.15, y], [0, y - 0.12], [0.15, y], [0, y + 0.12]], -0.66, 0.05), b.wear)
      for (let i = 0; i < rings; i++) c.add(loft([[5.38 + i * 0.15, 0.38 - i * 0.03, 0.38 - i * 0.03, -0.09 + bend * 0.68], [5.48 + i * 0.15, 0.38 - i * 0.03, 0.38 - i * 0.03, -0.11 + bend * 0.72]], { soft: 2, sides: 14 }), paint('#ffd84a'))
    })
    const legs = [[-1, -0.35], [1, -0.35], [1, 0.75], [-1, 0.75]].map(([k, z]) => b.part([k * 0.36, 3.1, 0.2 + z * 0.4], (c) => {
      leg(c, [k * 0.62, 0.42, z * 0.7], [k * 0.86, -3.02, z * 1.35], [0.17, 0.12, 0.06], b.dark)
      c.add(worm([[k * 0.84, -2.95, z * 1.35], [k * 0.9, -3.06, z * 1.35 - 0.4]], [0.07, 0.03], { sides: 6 }), b.dark)
    }, b.ground))
    // folded, which is meant kindly
    const large = [-1, 1].map((k) => b.part([k * 0.46 * thin, 5.15, -0.12 + bend * 0.4], (c) => {
      c.add(worm([[0, 0, 0], [k * 0.34, -0.5, -0.32], [k * 0.4, -1.05, -0.5]], [0.17, 0.16, 0.13], { sides: 8 }), b.skin)
      c.add(worm([[k * 0.4, -1.08, -0.48], [k * 0.42, -0.5, -0.85], [k * 0.36, 0.28, -1.12]], [0.13, 0.25 * thin, 0.13], { sides: 9 }), b.skin)
      c.add(worm([[k * 0.36, 0.3, -1.12], [k * 0.33, -0.2, -1.32], [k * 0.3, -0.82, -1.28]], [0.12, 0.1, 0.02], { sides: 7 }), b.dark)
      for (const t of [0.15, 0.4, 0.65, 0.9]) c.add(worm([[k * (0.41 - t * 0.04), -0.75 + t * 0.95, -0.88 - t * 0.26], [k * (0.4 - t * 0.04), -0.82 + t * 0.95, -1.06 - t * 0.22]], [0.06, 0.012], { sides: 5, steps: 1 }), INK)
    }))
    const small = [-1, 1].map((k) => b.part([k * 0.44 * thin, 4.2, 0], (c) => { c.arm([[0, 0, 0], [k * 0.52, -0.32, 0], [k * 0.56, -0.62, -0.42], [k * 0.42, -0.72, -0.72]], 0.1, b.young ? b.skin : b.wear, { side: k, size: 0.5, hand: b.skin }) }))
    const head = b.part([0, 6.0, -0.22 + bend], (c) => {
      const h = egg({ w: 0.78, h: 0.55, d: 0.5, y: 0.42, z: -0.1, soft: 2.3, up: 2.1, jaw: (s) => (s > 0 ? 1 : 1 - 0.55 * s * s) })
      c.add(h.solid(22, 12), b.skin)
      for (const k of [-1, 1]) c.add(egg({ w: 0.36, h: 0.5, d: 0.38, y: 0.62, z: -0.12, soft: 2.1, up: 2.1 }).solid(14, 9).map((g) => g.rotateZ(-k * 0.3).translate(k * 0.68, 0, 0)), b.dark)
      const [w, tall] = b.young ? [0.62, 0.78] : [0.52, 0.72]
      // the dot in them looks at you wherever you stand, as it does at home
      eyes(c, h, 0.52, 0.62, w, tall, { turn: 0.5, out: 0.16, white: pale(b.skin, 0.78), lid: 0.16, tilt: 0.03, pupil: [0.32, 0.36], soft: 2.1 })
      facets(c, h, 0.52, 0.62, w, tall, 0.5, 0.18)
      c.mouth([0, 0.13, h.front(0, 0.13) - 0.04], 0.36, b.one([-0.06, 0.06]), { thick: 0.055, open: 0.34 })
      for (const k of [-1, 1]) c.add(worm([[k * 0.14, 0.02, -0.42], [k * 0.17, -0.12, -0.52], [k * 0.06, -0.2, -0.5]], [0.06, 0.05, 0.015], { sides: 6 }), b.dark)
      if (b.old) { for (const k of [-1, 1]) c.ink(Array.from({ length: 15 }, (_, i): Corner => { const a = (i / 14) * Math.PI * 2; return [k * 0.17 + Math.sin(a) * 0.13, 0.32 + Math.cos(a) * 0.11, -0.68] })); c.ink([[-0.05, 0.34, -0.68], [0.05, 0.34, -0.68]]) }
      for (const x of [-0.14, 0, 0.14]) c.add(egg({ w: 0.06, h: 0.06, d: 0.05, y: x ? 0.84 : 0.92, z: -0.5 }).solid(8, 6).map((g) => g.translate(x, 0, 0)), INK)
    })
    if (b.young) head.scale.setScalar(1.25)
    const horns = [-1, 1].map((k) => b.part([k * 0.18, 0.9, -0.3], (c) => { c.add(worm([[0, 0, 0], [k * 0.22, 0.65, -0.18], [k * 0.7, 1.15, 0], [k * 1.15, 1.2, 0.35]], [0.06, 0.04, 0.03, 0.012], { sides: 6, steps: 12 }), deep(b.skin, 0.5)) }, head))
    b.spots.hand = { on: small[1], at: [0.42, -1.0, -0.78], wide: 0.17 }
    let watch = 0
    return (m) => {
      step(legs, m, { late: AROUND })
      bob(b, m, 0.02)
      // still, and then it is somewhere else
      const to = Math.sin(Math.floor(m.time * 0.45) * 2.7) * 0.4 * (1 - m.going)
      watch += (to - watch) * Math.min(1, m.seconds * 14)
      const q = mood(m)
      head.rotation.set(q.mad * -0.15 + q.shut * 0.25, watch, Math.sin(Math.floor(m.time * 0.3) * 1.9) * 0.16 * (1 - m.going) + m.say * Math.sin(m.time * 4) * 0.05)
      large.forEach((o, i) => o.rotation.set(-q.up * 0.35 + q.mad * 0.35 + m.say * Math.max(0, Math.sin(m.time * 3.6 + i * 2.6)) * 0.4 + Math.sin(m.time * 1.2) * 0.02, 0, (i ? 1 : -1) * (0.04 + q.mad * 0.2)))
      arms(small, m, { swing: 0.15 })
      feelers(horns, m)
    }
  },
}
