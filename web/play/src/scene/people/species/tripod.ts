import { ball, egg, hem, loft, type Species, worm, step } from './kit'
import { THIRDS } from './gait'

/** Three legs, no top to speak of. It looks at you from below, upside down, and means well. */
export const tripod: Species = {
  name: 'Teeter', high: 8, wide: 2.2, skins: ['#c86a5a', '#5a9a8a', '#8a7ac8', '#c8a040'],
  make(b) {
    const round = { soft: 2.1, sides: 26 }
    const hips = b.part([0, 7.2, 0], (c) => {
      const seat = [[-0.1, 1.1, 1.1], [0.05, 1.42, 1.42], [0.5, 1.46, 1.46], [0.74, 1.2, 1.2]] as [number, number, number][]
      c.add(loft(seat, round), b.wear).ink(hem(seat[1], round), hem(seat[2], round))
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; c.add(ball(0.2, 0.12, 0.2, [Math.sin(a) * 0.7, 0.76, Math.cos(a) * 0.7], 8), b.trim) }
      c.add(loft([[-0.5, 0.7, 0.7], [0, 0.95, 0.95]], { soft: 2, sides: 18 }), b.dark)
    })
    const low = b.some(0, 1.1)
    const head = b.part([0, 6.75 - low, 0], (c) => {
      c.add(worm([[0, 0.1 + low, 0], [0, -0.4 + low * 0.5, 0], [0, -0.9, -0.05]], [0.34, 0.26, 0.32], { sides: 12 }), b.skin).add(egg({ w: 0.98, h: 0.88, d: 0.86, y: -1.6, soft: 2.6 }).solid(24, 14), b.skin)
      // everything is where it should be, the other way around
      c.eye([0, -1.95, -0.92], 0.82, 0.78, { pupil: [0.4, 0.44] })
      for (const k of [-1, 1]) c.eye([k * 0.6, -1.6, -0.82], 0.4, 0.4, { lid: 0.2 }).add(worm([[k * 0.5, -2.3, 0], [k * 0.72, -2.85, -0.1], [k * 0.52, -3.2, -0.2]], [0.13, 0.1, 0.03], { sides: 7 }), b.dark)
      c.mouth([0, -1.14, -0.82], 0.66, -0.16)
    })
    const legs = [0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2 + Math.PI
      const [x, z] = [Math.sin(a), -Math.cos(a)]
      return b.part([x * 0.95, 7.1, z * 0.95], (c) => {
        c.add(worm([[0, 0, 0], [x * 1.0, -1.5, z * 1.0], [x * 0.75, -3.4, z * 0.75], [x * 1.1, -6.8, z * 1.1]], [0.34, 0.27, 0.24, 0.16], { sides: 10 }), b.skin).add(ball(0.72, 0.56, 0.72, [x * 0.86, -2.9, z * 0.86], 10), b.dark)
        c.shoe([x * 1.1, -6.74, z * 1.1], 1.0, b.wear, b.trim)
      }, b.ground)
    })
    return (m) => {
      step(legs, m, { late: THIRDS })
      hips.rotation.set(Math.sin(m.phase) * 0.04 * m.going, 0, Math.cos(m.phase) * 0.05 * m.going)
      head.rotation.set(Math.sin(m.phase - 0.6) * 0.12 * m.going, Math.sin(m.time * 0.5) * 0.4, Math.sin(m.time * 0.8) * 0.1 + m.say * Math.sin(m.time * 7) * 0.08)
    }
  },
}
