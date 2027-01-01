import { ball, type Corner, deep, egg, hem, type Lump, loft, pale, paint, slab, type Species, WHITE, worm, step } from '@/scene/people/species/kit'
import { crease, stare, teeth, upon } from '@/scene/people/species/figure'
import { arms, bob, mood, toes } from './kin'

/** Three feet of postman, and a sail on the back of it. Letters go where the wind goes. So does he. */
export const sail: Species = {
  name: 'Leewin', high: 4.6, wide: 1.4, skins: ['#3f5a94', '#4a5494', '#3a6690', '#545a8c'],
  cloths: ['#e8a868', '#e89a58', '#ecb47c'], things: ['paper', 'bag', 'paper', 'lamp'],
  make(b) {
    const belly = pale(b.skin, 0.55)
    const [cloth, pattern] = [b.wear, b.one(['rays', 'eye', 'band'])]
    const big = b.young ? 0.55 : b.kind === 'racer' ? 1.3 : b.some(0.9, 1.12)
    const g = egg({ w: 0.5, h: 0.78, d: 0.44, y: 1.4, z: 0.04, soft: 2.4, up: 2.3, bend: (s) => [0, 0.1 * -s] })
    const trunk = b.part([0, 0, 0], (c) => {
      c.add(g.solid(20, 13), b.skin).add(egg({ w: 0.36, h: 0.62, d: 0.12, y: 1.36, z: -0.33, soft: 2.3 }).solid(16, 10), belly)
      for (const y of [1.0, 1.2, 1.4, 1.6]) c.ink([[-0.24, y + 0.02, -0.425], [0, y, -0.462], [0.24, y + 0.02, -0.425]])
      if (b.young) return
      // the bag of the post, and a cap with a string on it
      c.add(worm([[-0.4, 1.98, 0.02], [-0.1, 1.72, -0.4], [0.3, 1.3, -0.44], [0.52, 1.02, -0.1]], [0.055, 0.055], { sides: 7, steps: 10, flat: 0.5 }), paint('#8a4a34'))
      c.add(egg({ w: 0.15, h: 0.27, d: 0.32, y: 0.9, soft: 4, up: 4 }).solid(16, 9).map((o) => o.translate(0.6, 0, 0)), paint('#a85a3c')).add(slab([[0.76, 0.96], [0.76, 1.3], [0.7, 1.3], [0.7, 0.96]], -0.14, 0.24), WHITE)
    })
    // set to the wind, on one side or the other
    const set = b.some(0.55, 0.95) * (b.roll() < 0.5 ? -1 : 1)
    // held up by nine long bones, and let down for the night
    const sheet = b.part([0, 1.42, 0.3], (c) => {
      const n = 9
      const way = (i: number, r = 1): Corner => { const a = -0.62 + (i / (n - 1)) * 2.62; const l = (1.5 + 0.55 * Math.sin((i / (n - 1)) * Math.PI)) * big * r; return [0, Math.cos(a) * l, Math.sin(a) * l * 0.92] }
      const from = (i: number): Corner => { const t = i / (n - 1); return [0, 0.62 - t * 1.32, -0.1 + 0.14 * Math.sin(t * 3)] }
      const mix = (p: Corner, q: Corner, t: number): Corner => [0, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
      const rim = Array.from({ length: n - 1 }, (_, i) => [way(i), mix(mix(way(i), way(i + 1), 0.5), from(i), 0.13)]).flat().concat([way(n - 1)])
      const side = (all: Corner[], off: number, color: Parameters<Lump['add']>[1]) => { const o = slab(all.map(([, y, z]): [number, number] => [z, y]), -0.03 - off, 0.06 + off * 2); o.rotateY(-Math.PI / 2); c.add(o, color) }
      side([...rim, ...Array.from({ length: n }, (_, i) => from(n - 1 - i))], 0, cloth)
      if (pattern === 'rays') for (const i of [1, 3, 5, 7]) side([from(i), way(i, 0.97), mix(mix(way(i), way(i + 1), 0.5), from(i), 0.17), from(Math.min(n - 1, i + 1))], 0.012, deep(cloth, 0.72))
      if (pattern === 'band') for (const [p, q] of [[0.5, 0.62], [0.72, 0.8]]) side([...Array.from({ length: n }, (_, i) => mix(from(i), way(i), p)), ...Array.from({ length: n }, (_, i) => mix(from(n - 1 - i), way(n - 1 - i), q))], 0.012, deep(cloth, 0.62))
      if (pattern === 'eye') { const m = mix(from(4), way(4), 0.62); const disc = (r: number, off: number, color: Parameters<Lump['add']>[1]) => side(Array.from({ length: 16 }, (_, i): Corner => [0, m[1] + Math.cos(i * 0.3927) * r, m[2] + Math.sin(i * 0.3927) * r]), off, color); disc(0.42 * big, 0.012, WHITE); disc(0.29 * big, 0.02, deep(b.skin, 0.8)); disc(0.13 * big, 0.028, cloth) }
      for (let i = 0; i < n; i++) c.add(worm([from(i), mix(from(i), way(i), 0.55), way(i, 1.05)], [0.06, 0.045, 0.02], { sides: 6, steps: 4 }), b.skin)
      if (b.old) side([mix(from(5), way(5), 0.4), mix(from(6), way(6), 0.42), mix(from(6), way(6), 0.66), mix(from(5), way(5), 0.62)], 0.03, paint('#8ab0a4'))
    }, trunk)
    const h = egg({ w: 0.56, d: 0.6, h: 0.46, y: 0.42, soft: 2.4, up: 2.2, jaw: (v) => 1 - 0.1 * Math.max(0, v) })
    const head = b.part([0, 2.06, -0.14], (c) => {
      c.add(h.solid(24, 12), b.skin)
      stare(c, h, { x: 0.245, y: 0.62, r: 0.215, pupil: 0.26, brow: { color: deep(b.skin, 0.5), w: 0.36, thick: 0.08, up: 0.03, tilt: b.one([0.1, -0.12, 0]) } })
      c.mouth([0, 0.24, 0], 0.74, 0.1, { thick: 0.05, open: 0.34, on: h })
      teeth(c, h, [[-0.2, 0.27, 0.07, -0.09], [0.02, 0.255, 0.07, -0.08], [0.22, 0.27, 0.07, -0.09]])
      for (const k of [-1, 1]) { c.add(ball(0.05, 0.05, 0.03, upon(h, k * 0.07, 0.42, 0.0), 6), deep(b.skin, 0.5)); crease(c, h, [[k * 0.4, 0.4], [k * 0.28, 0.36], [k * 0.17, 0.39]]) }
      if (!b.young) { const top = [[0.8, 0.44, 0.44, 0.04], [0.86, 0.46, 0.46, 0.04], [1.04, 0.42, 0.42, 0.06], [1.1, 0.3, 0.3, 0.07]] as [number, number, number, number][]; c.add(loft(top, { soft: 2.2, sides: 18 }), paint('#a83c3c')).ink(hem(top[1], { soft: 2.2 })).add(slab([[-0.32, 0.8], [0.32, 0.8], [0.24, 0.88], [-0.24, 0.88]], -0.72, 0.34), paint('#5a2a30')).add(ball(0.14, 0.12, 0.05, [0, 0.96, -0.4], 8), paint('#f0d070')) }
      if (b.old) for (const k of [-1, 0, 1]) c.add(worm([[k * 0.1, 0.04, -0.44], [k * 0.16, -0.24, -0.46]], [0.07, 0.01], { sides: 6, steps: 3 }), WHITE)
    }, trunk)
    if (b.young) head.scale.setScalar(1.15)
    const tail = b.part([0, 0.86, 0.36], (c) => c.add(worm([[0, 0.1, -0.1], [0, -0.42, 0.34], [0, -0.62, 0.8], [0.1, -0.44, 1.2]], [0.3, 0.2, 0.11, 0.015], { sides: 10, steps: 12 }), b.skin), trunk)
    const legs = [-1, 1].map((k) => b.part([k * 0.3, 0.86, 0.02], (c) => { c.add(worm([[0, 0.06, 0], [k * 0.12, -0.32, -0.12], [k * 0.08, -0.74, 0.02]], [0.23, 0.17, 0.1], { sides: 9, steps: 8 }), b.skin); toes(c, [k * 0.08, -0.82, 0.02], 0.44, 0.09, belly, 3, 0.5) }, b.ground))
    const hands = [-1, 1].map((k) => b.part([k * 0.42, 1.92, -0.04], (c) => c.arm([[0, 0, 0], [k * 0.34, -0.36, 0], [k * 0.4, -0.64, -0.26], [k * 0.34, -0.72, -0.48]], 0.115, b.skin, { side: k, size: 0.5, cuff: b.skin }), trunk))
    b.spots.hand = { on: hands[1], at: [0.3, -0.98, -0.52], wide: 0.24 }
    return (m) => {
      const q = mood(m)
      step(legs, m)
      arms(hands, m, { swing: 0.6 })
      bob(b, m, 0.1)
      // it catches whatever there is
      sheet.rotation.set(q.shut * 0.5 + q.low * 0.4 - q.up * 0.2, set * (1 - m.going * 0.5) + Math.sin(m.time * 0.8) * 0.12 + Math.sin(m.phase) * 0.15 * m.going, Math.sin(m.time * 0.6) * 0.1 + Math.sin(m.phase - 0.8) * 0.14 * m.going)
      trunk.rotation.x = -0.12 * m.going
      tail.rotation.y = Math.sin(m.time * 1.3) * 0.2 + Math.sin(m.phase) * 0.35 * m.going
      head.rotation.set(0.1 * m.going + q.shut * 0.2 - q.up * 0.12, Math.sin(m.time * 0.8) * 0.2, m.say * Math.sin(m.time * 6) * 0.06)
    }
  },
}
