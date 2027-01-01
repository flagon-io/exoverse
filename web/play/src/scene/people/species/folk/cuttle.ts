import { type Corner, deep, egg, hem, loft, pale, paint, type Species, worm } from '@/scene/people/species/kit'
import { arms, eyes, mood } from './kin'

/** It walks on what others hold cutlery with, and says things with its skin: rings come up when it is cross, spots when it is glad. */
export const cuttle: Species = {
  name: 'Chromari', high: 5.7, wide: 1.7, skins: ['#c98a7a', '#8a7ab8', '#4a9aa0', '#d9a05a', '#b85a7a', '#7a9a8a'],
  cloths: ['#fff0d0', '#2f3a5c', '#e8b23a', '#2f6a6a', '#c0432f'], things: ['paper', 'umbrella', 'book', 'mug'],
  make(b) {
    const frill = b.some(0.24, 0.5)
    const cross = b.one([deep(b.skin, 0.38), paint('#7a1f3a'), paint('#2a2450')])
    const glad = b.one(['#ffe08a', '#fff4e0', '#8ff0d8'].map(paint))
    const long = b.young ? 0.72 : b.some(0.92, 1.12)
    // the back of the head goes up and back like a loaf
    const loaf: [y: number, w: number, d: number, z: number][] = [[2.9, 0.62, 0.6, 0], [3.2, 0.78, 0.74, 0.02], [3.7, 0.86, 0.78, 0.12], [3.9 + 0.5 * long, 0.8, 0.68, 0.34], [3.9 + 1.1 * long, 0.56, 0.48, 0.66], [3.9 + 1.5 * long, 0.26, 0.24, 0.92], [3.9 + 1.66 * long, 0.03, 0.03, 1.02]]
    const on = (y: number) => { const i = Math.max(1, loaf.findIndex((r) => r[0] >= y)); const [p, q] = [loaf[i - 1], loaf[i]]; const t = (y - p[0]) / (q[0] - p[0]); return [1, 2, 3].map((n) => p[n] + (q[n] - p[n]) * t) }
    const head = b.part([0, 0, 0], (c) => {
      c.add(loft(loaf, { soft: 2.2, sides: 24 }), b.skin)
      // a hem that is never quite still
      for (const k of [-1, 1]) {
        const edge = (t: number, out: number): Corner => { const y = 3.35 + t * (0.5 + 1.62 * long); const [w, , z] = on(Math.min(3.89 + 1.66 * long, y)); return [k * (w + out + Math.sin(t * 24) * 0.05 * (out > 0.1 ? 1 : 0)), y + Math.cos(t * 24) * 0.04, z + 0.08 + Math.cos(t * 24) * (out > 0.1 ? 0.1 : 0)] }
        c.add(worm(Array.from({ length: 17 }, (_, i) => edge(i / 16, frill * 0.42 * Math.sin(Math.PI * Math.min(1, (i / 16) * 1.05 + 0.02)) ** 0.5)), [0.03, frill * 0.5, frill * 0.6, frill * 0.4, 0.02], { sides: 6, steps: 34, flat: 0.22 }), pale(b.skin, 0.5))
      }
      const h = egg({ w: 0.84, h: 0.6, d: 0.78, y: 3.5, z: 0.06, soft: 2.3, up: 2.2 })
      eyes(c, h, 0.44, 3.62, 0.56, 0.58, { turn: 0.5, out: 0.09, lid: 0.2, soft: 2.2, pupil: [0.74, 0.3], white: paint('#fff6d8') }, { color: deep(b.skin, 0.55), thick: 0.12, up: 0.04 })
      c.mouth([0, 3.12, h.front(0, 3.12) - 0.05], 0.44, b.one([0.05, -0.05]), { thick: 0.06, open: 0.4 })
      if (b.old) for (const y of [4.3, 4.55]) c.ink(hem([y, on(y)[0] + 0.01, on(y)[1] + 0.01, on(y)[2]], { soft: 2.2 }).slice(6, 13))
    })
    /** What lies under the skin, and comes through. */
    const rings = b.part([0, 0, 0], (c) => { for (const y of [4.25, 4.62, 5.0, 5.35]) { const top = y * (0.5 + long * 0.5); if (top > 3.8 + 1.5 * long) continue; const [[w, d, z], [w2, d2, z2]] = [on(top), on(top + 0.17)]; c.add(loft([[top, w * 1.0, d * 1.0, z], [top + 0.17, w2 * 1.0, d2 * 1.0, z2]], { soft: 2.2, sides: 24 }), cross) } }, head)
    const spots = b.part([0, 0, 0], (c) => { for (const [a, y, r] of [[-0.3, 4.3, 0.17], [0.42, 4.5, 0.2], [0.05, 4.85, 0.14], [-0.7, 4.75, 0.17], [1.4, 4.2, 0.2], [-1.5, 4.25, 0.22], [2.3, 4.5, 0.2], [-2.4, 4.4, 0.2], [0.75, 5.0, 0.13]]) { const top = 3.9 + (y - 3.9) * long; const [w, d, z] = on(top); const [p, q] = [Math.sin(a) * w, -Math.cos(a) * d + z]; c.add(egg({ w: r, h: r, d: r }).solid(9, 7).map((g) => g.translate(p * 0.87, top, z + (q - z) * 0.87)), glad) } }, head)
    b.part([0, 0, 0], (c) => {
      c.add(loft([[1.5, 0.66, 0.62], [2.2, 0.62, 0.58], [2.95, 0.5, 0.48]], { soft: 2.2 }), b.skin)
      if (b.young) return
      // buttoned to one side, and damp at the collar
      const vest = [[1.62, 0.76, 0.72], [1.69, 0.78, 0.74], [2.3, 0.7, 0.66], [2.86, 0.58, 0.56]] as [number, number, number][]
      c.add(loft(vest, { soft: 2.3, open: true, sides: 20 }), b.wear).ink(hem(vest[1], { soft: 2.3 }), [[0.24, 2.8, -0.52], [0.28, 2.2, -0.64], [0.32, 1.69, -0.7]])
      for (const y of [2.6, 2.25, 1.92]) c.add(egg({ w: 0.075, h: 0.075, d: 0.05, y, z: -0.6 - (2.7 - y) * 0.13 }).solid(8, 6).map((g) => g.translate(0.4, 0, 0)), b.trim)
      c.add(loft([[2.78, 0.6, 0.58], [2.84, 0.72, 0.7], [3.02, 0.72, 0.7], [3.08, 0.6, 0.58]], { soft: 2, sides: 20 }), b.trim)
    })
    const legs = Array.from({ length: 6 }, (_, i) => { const a = 0.5 + (i / 6) * Math.PI * 2; const [s, t] = [Math.sin(a), -Math.cos(a)]; return b.part([s * 0.42, 1.75, t * 0.4], (c) => { c.add(worm([[0, 0, 0], [s * 0.4, -0.55, t * 0.38], [s * 0.42, -1.35, t * 0.42], [s * 0.72, -1.62, t * 0.7], [s * 1.0, -1.5, t * 0.98]], [0.27, 0.23, 0.17, 0.11, 0.02], { sides: 9, steps: 14 }), b.skin); for (const [q, y] of [[0.6, -1.0], [0.62, -1.3]]) c.add(egg({ w: 0.07, h: 0.07, d: 0.07, y }).solid(6, 5).map((g) => g.translate(s * q * 0.92, 0, t * q * 0.9)), pale(b.skin, 0.6)) }, b.ground) })
    const both = [-1, 1].map((k) => b.part([k * 0.56, 2.6, -0.08], (c) => {
      if (!b.young) c.add(worm([[0, 0, 0], [k * 0.4, -0.35, 0]], [0.22, 0.25], { sides: 10, steps: 3 }), b.wear)
      c.add(worm([[k * 0.1, -0.08, 0], [k * 0.58, -0.58, -0.02], [k * 0.66, -1.1, -0.22], [k * 0.46, -1.35, -0.6], [k * 0.36, -1.12, -0.82]], [0.16, 0.16, 0.14, 0.12, 0.03], { sides: 9, steps: 14 }), b.skin).add(worm([[k * 0.5, -1.32, -0.5], [k * 0.52, -1.42, -0.86], [k * 0.42, -1.3, -0.98]], [0.1, 0.13, 0.03], { sides: 7 }), b.skin)
    }))
    b.spots.hand = { on: both[1], at: [0.46, -1.42, -0.72], wide: 0.24 }
    b.spots.given = { hat: { on: head, at: [0, 3.9 + 1.12 * long, 0.62], wide: 0.46 } }
    let [much, more] = [0, 0]
    return (m) => {
      const q = mood(m)
      const go = Math.min(1, m.seconds * 5)
      much += ((q.mad > 0.15 || q.low > 0.3 ? 1 : 0) - much) * go
      more += ((q.joy > 0.4 ? 1 : 0) - more) * go
      rings.scale.set(0.93 + much * 0.1, 1, 0.93 + much * 0.1); rings.visible = much > 0.03
      rings.position.z = 0.03 * (1 - much)
      spots.scale.set(0.9 + more * 0.13, 1, 0.9 + more * 0.13); spots.visible = more > 0.03
      legs.forEach((o, i) => o.rotation.set(Math.sin(m.phase * 1.3 + i * 2.1) * 0.3 * m.going + Math.sin(m.time * 1.2 + i) * 0.02, 0, Math.cos(m.phase * 1.3 + i * 2.1) * 0.16 * m.going))
      b.body.position.y = Math.sin(m.time * 1.5) * 0.03 + Math.sin(m.phase * 2.6) * 0.04 * m.going
      b.body.rotation.z = Math.sin(m.time * 0.8) * 0.02
      arms(both, m, { swing: 0.35, out: q.joy * 0.05 })
      head.rotation.set(q.shut * 0.1 - q.up * 0.06, Math.sin(m.time * 0.5) * 0.14, Math.sin(m.time * 0.9) * 0.03)
    }
  },
}
