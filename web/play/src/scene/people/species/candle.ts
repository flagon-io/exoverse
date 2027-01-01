import * as T from 'three'
import { ball, clearly, hem, INK, loft, paint, type Species, step, worm } from './kit'

/** It is on fire, and would rather not talk about it. */
export const candle: Species = {
  name: 'Tallow', high: 5.4, wide: 1.4, skins: ['#fff0d0', '#ffc8c8', '#c8d8ff', '#d8f0c0'],
  make(b) {
    const tall = b.some(0.8, 1.2)
    const top = 1.1 + 2.7 * tall
    const wax = b.part([0, 0, 0], (c) => {
      c.add(loft([[0.95, 0.8, 0.8], [1.1, 0.86, 0.86], [top - 0.2, 0.78, 0.78], [top, 0.66, 0.66]], { soft: 2.1, sides: 22 }), b.skin)
      // what ran down, and stayed there
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + b.some(-0.2, 0.2); if (Math.cos(a) > 0.75) continue; const l = b.some(0.5, 1.7) * tall; const [x, z] = [Math.sin(a), -Math.cos(a)]; c.add(worm([[x * 0.6, top - 0.02, z * 0.6], [x * 0.84, top - 0.12, z * 0.84], [x * 0.9, top - l * 0.6, z * 0.9], [x * 0.92, top - l, z * 0.92]], [0.14, 0.17, 0.13, 0.17], { sides: 8 }), b.light) }
      const y = top - 1.05
      for (const k of [-1, 1]) c.eye([k * 0.33, y, -0.82], 0.5, 0.62, { lid: 0.5 }).add(ball(0.44, 0.1, 0.08, [k * 0.33, y - 0.44, -0.8], 8), b.dark)
      c.mouth([0, y - 0.72, -0.86], 0.42, -0.1)
      const dish = [[0.72, 0.8, 0.8], [0.78, 1.16, 1.16], [0.94, 1.24, 1.24], [1.0, 1.1, 1.1]] as [number, number, number][]
      c.add(loft(dish, { soft: 2, sides: 26 }), b.wear).ink(hem(dish[2], { soft: 2, sides: 26 })).add(worm([[1.15, 0.88, 0], [1.7, 1.1, 0], [1.66, 0.55, 0], [1.1, 0.75, 0]], [0.1, 0.1], { sides: 8 }), b.wear)
      c.add(worm([[0, top - 0.2, 0], [0.04, top + 0.3, 0]], [0.06, 0.05], { sides: 6 }), INK)
      // a bucket, just in case
      c.add(worm([[-0.8, 2.1, -0.1], [-1.2, 1.75, -0.2], [-1.42, 1.5, -0.3]], [0.13, 0.12, 0.14], { sides: 8 }), b.skin).add(loft([[0.45, 0.28, 0.28, -0.3, -1.5], [1.05, 0.38, 0.38, -0.3, -1.5]], { soft: 2, sides: 14 }), paint('#d5402f')).add(loft([[1.04, 0.32, 0.32, -0.3, -1.5], [1.07, 0.32, 0.32, -0.3, -1.5]], { soft: 2, sides: 14 }), paint('#5fb4e8')).add(worm([[-1.86, 1.05, -0.3], [-1.5, 1.48, -0.3], [-1.14, 1.05, -0.3]], [0.035, 0.035], { sides: 5 }), INK)
    })
    const tongue = (r: number, h: number, c: string, o: number) => new T.Mesh(new T.LatheGeometry([[0.001, 0], [r * 0.7, h * 0.1], [r, h * 0.3], [r * 0.7, h * 0.6], [0.001, h]].map(([x, y]) => new T.Vector2(x, y)), 12), clearly(c, o))
    const flame = new T.Group().add(tongue(0.36, 1.25, '#ff9a2a', 0.92), tongue(0.2, 0.75, '#fff0a0', 1))
    flame.position.x = 0.03
    b.body.add(flame)
    const legs = [-0.34, 0.34].map((x) => b.part([x, 0.8, 0], (c) => { c.add(loft([[-0.46, 0.13, 0.13], [0, 0.15, 0.15]], { soft: 2, sides: 9 }), b.dark); c.shoe([0, -0.46, 0], 0.92, b.trim) }, b.ground))
    return (m) => {
      step(legs, m)
      const f = Math.sin(m.time * 11) * 0.07 + Math.sin(m.time * 7.3) * 0.06
      flame.scale.set(1 - f * 0.5, 1 + f + m.say * 0.25, 1 - f * 0.5)
      flame.rotation.set(m.going * 0.5, 0, Math.sin(m.time * 3.1) * 0.08)
      wax.position.y = m.ride
      wax.rotation.z = -m.lean * 0.07 + Math.sin(m.time * 0.7) * 0.025
      flame.position.y = top + 0.12 + wax.position.y
    }
  },
}
