import type * as T from 'three'
import { skinOf } from '@/engine/paint/clay'
import { type Corner, deep, egg, hem, loft, pale, paint, type Species, worm, step } from '@/scene/people/species/kit'
import { AROUND } from '@/scene/people/species/gait'
import { dot, eyes, mood } from './kin'

/** All neck and good manners. It has no hands, and does with its whiskers what others do with fingers. */
export const grazer: Species = {
  name: 'Orreck', high: 10.2, wide: 2.1, skins: ['#d9a866', '#b8896a', '#e8d2a8', '#8fa08a', '#c9907a', '#9a8a9a'],
  cloths: ['#c0432f', '#2f6a8a', '#e0a52c', '#4f7a5a', '#8a3f6a'],
  make(b) {
    const pattern = b.one(['patches', 'stripes', 'dapples'])
    const mark = b.one([deep(b.skin, 0.62), pale(b.skin, 0.6), deep(b.skin, 0.45)])
    const horn = b.young ? 'knobs' : b.one(['knobs', 'spoons', 'lyre'])
    const hoof = deep(b.skin, 0.35)
    const mane = b.one([hoof, paint('#fff0d8'), deep(b.wear, 0.8)])
    const long = b.young ? 0.72 : b.some(0.94, 1.08)
    b.part([0, 0, 0], (c) => {
      const h = egg({ w: 1.12, h: 1.0, d: 1.75, y: 4.0, z: 0.9, soft: 2.4, up: 2.3, bend: (s) => [0, 0.12 * s] })
      c.add(h.solid(26, 14), b.skin)
      if (pattern === 'patches') for (const [a, y, r] of [[1.3, 4.4, 0.42], [1.75, 3.7, 0.46], [2.3, 4.5, 0.4], [4.0, 4.4, 0.42], [4.55, 3.7, 0.46], [5.0, 4.5, 0.36], [2.75, 3.6, 0.36], [1.0, 3.6, 0.32], [5.3, 3.6, 0.32]]) { const p = h.at(a, y, -r * 0.72); c.add(egg({ w: r, h: r, d: r, soft: 3, up: 3 }).solid(8, 6).map((g) => g.translate(...p)), mark) }
      if (pattern === 'dapples') for (let i = 0; i < 18; i++) { const r = 0.12 + (i % 3) * 0.05; const p = h.at(1 + ((i * 0.618) % 1) * 4.3, 3.5 + ((i * 0.37) % 1) * 1.1, -r * 0.6); c.add(egg({ w: r, h: r, d: r }).solid(7, 5).map((g) => g.translate(...p)), mark) }
      if (pattern === 'stripes') for (const z of [0.0, 0.55, 1.1, 1.65]) { const r = Math.sqrt(1 - ((z - 0.9) / 1.75) ** 2); c.add(worm(Array.from({ length: 9 }, (_, i): Corner => { const a = -1.75 + (i / 8) * 3.5; return [Math.sin(a) * 1.14 * r, 4.02 + Math.cos(a) * 1.02 * r, z + Math.abs(a) * 0.1] }), [0.02, 0.12, 0.14, 0.12, 0.02], { sides: 5, steps: 14, flat: 0.5 }), mark) }
      c.add(worm([[0, 4.5, 2.5], [0, 4.2, 2.95], [0.05, 3.3, 3.05]], [0.16, 0.1, 0.07], { sides: 7 }), b.skin).add(worm([[0.05, 3.4, 3.05], [0.05, 3.0, 3.08], [0.08, 2.6, 3.0]], [0.08, 0.22, 0.03], { sides: 7 }), mane)
      if (b.young) return
      // the family, woven, and what the family needs on the way
      const on = (z: number, a: number, off: number): Corner => { const r = Math.sqrt(Math.max(0.05, 1 - ((z - 0.95) / 1.85) ** 2)); return [Math.sin(a) * (1.13 * r + off), 4.0 + Math.cos(a) * (1.02 * r + off), z] }
      const cloth = (from: number, to: number, off: number, color: T.Color) => c.add([skinOf(20, 6, (u, v) => on(from + (to - from) * (1 - v), -1.8 + u * 3.6, off), false), ...[from, to].map((z, n) => skinOf(20, 1, (u, v) => on(z, -1.8 + u * 3.6, (n ? 1 - v : v) * off), false))], color)
      cloth(0.1, 1.8, 0.05, b.wear)
      for (const z of [0.2, 1.52]) cloth(z, z + 0.18, 0.075, b.trim)
      for (let i = -3; i < 4; i++) { const p = on(0.95, i * 0.5, 0.06); c.put({ x: p[0], y: p[1], z: 0.95, turn: [0, 0, -i * 0.5] }, () => c.add(loft([[-0.02, 0.17, 0.3], [0.03, 0.17, 0.3]], { soft: 1.3, sides: 8 }), i % 2 ? b.trim : pale(b.wear, 0.55))) }
      c.ink(...[0.09, 1.81].map((z) => Array.from({ length: 21 }, (_, i) => on(z, -1.8 + (i / 20) * 3.6, 0.06))))
      for (const k of [-1, 1]) {
        c.add(egg({ w: 0.3, h: 0.46, d: 0.5, y: 3.0, z: 0.95, soft: 3.4, up: 3 }).solid(14, 10).map((g) => g.translate(k * 1.36, 0, 0)), deep(b.wear, 0.7)).ink([[k * 1.67, 3.2, 0.6], [k * 1.69, 3.14, 0.95], [k * 1.67, 3.2, 1.3]])
      }
    })
    const neck = b.part([0, 4.5, -0.45], (c) => {
      const way: Corner[] = [[0, -0.4, 0.3], [0, 0.6, -0.2], [0, 1.9 * long, -0.4], [0, 3.4 * long, -0.5]]
      c.add(worm(way, [0.72, 0.5, 0.36, 0.34], { sides: 14, steps: 14 }), b.skin)
      for (const [i, y] of [0.7, 1.35, 2.0, 2.6, 3.1].entries()) if (pattern !== 'dapples') { const r = 0.5 - i * 0.035; for (const k of [-1, 1]) c.add(egg({ w: 0.16, h: 0.24, d: 0.24, soft: 3, up: 3 }).solid(8, 6).map((g) => g.translate(k * (r - 0.08), y * long + (k > 0 ? 0.2 : 0), -0.25 - y * 0.06)), mark) }
      for (let i = 0; i < 9; i++) { const y = 0.5 + i * 0.36; c.add(worm([[0, y * long, 0.12 - i * 0.055 + (i < 3 ? 0.08 : 0)], [0, (y + 0.22) * long, 0.5 - i * 0.055], [0, (y + 0.1) * long, 0.66 - i * 0.055]], [0.12, 0.13, 0.02], { sides: 6, steps: 4 }), mane) }
      if (b.young) return
      const y = 1.02 * long
      c.add(loft([[y, 0.52, 0.52, -0.28], [y + 0.05, 0.57, 0.57, -0.28], [y + 0.26, 0.54, 0.54, -0.3], [y + 0.3, 0.48, 0.48, -0.3]], { soft: 2, sides: 16 }), b.wear)
      // a bell, for whoever walks behind
      c.add(loft([[y - 0.42, 0.24, 0.24, -0.86], [y - 0.36, 0.23, 0.23, -0.86], [y - 0.05, 0.14, 0.14, -0.84], [y + 0.04, 0.06, 0.06, -0.84]], { soft: 2, sides: 12 }), paint('#ffd05c')).ink(hem([y - 0.36, 0.235, 0.235, -0.86], { soft: 2 }))
      if (b.old) for (const s of [0.42, 0.62]) c.add(loft([[y + s, 0.46 - s * 0.05, 0.46 - s * 0.05, -0.34], [y + s + 0.12, 0.45 - s * 0.05, 0.45 - s * 0.05, -0.35]], { soft: 2, sides: 14 }), b.trim)
    })
    const head = b.part([0, 3.4 * long, -0.5], (c) => {
      const h = egg({ w: 0.46, h: 0.5, d: 0.56, y: 0.28, z: -0.12, soft: 2.5, up: 2.3 })
      c.add(h.solid(20, 12), b.skin)
      const snout = egg({ w: 0.42, h: 0.32, d: 0.56, y: 0.02, z: -0.72, soft: 2.5, up: 2.4 })
      c.add(snout.solid(18, 11), pale(b.skin, 0.4))
      for (const k of [-1, 1]) {
        dot(c, [k * 0.14, 0.12, snout.front(k * 0.14, 0.12) - 0.02], 0.045)
        c.add(worm([[k * 0.36, 0.52, 0.05], [k * 0.82, 0.62, 0.1], [k * 1.12, 0.44, 0.02]], [0.09, 0.17, 0.02], { sides: 7, flat: 0.6 }), b.skin)
        if (horn === 'knobs') c.add(worm([[k * 0.2, 0.65, -0.02], [k * 0.24, 1.05, 0], [k * 0.25, 1.2, 0]], [0.075, 0.07, 0.13], { sides: 8, steps: 5 }), hoof)
        if (horn === 'spoons') c.add(worm([[k * 0.2, 0.65, 0], [k * 0.34, 1.05, 0.06], [k * 0.66, 1.45, 0.05]], [0.08, 0.08, 0.05], { sides: 7 }), hoof).add(egg({ w: 0.27, h: 0.4, d: 0.09, y: 1.62, z: 0.05 }).solid(12, 8).map((g) => g.translate(k * 0.74, 0, 0)), hoof)
        if (horn === 'lyre') c.add(worm([[k * 0.18, 0.65, 0], [k * 0.55, 1.15, 0.1], [k * 0.4, 1.7, 0.1], [k * 0.62, 2.1, 0]], [0.1, 0.09, 0.065, 0.015], { sides: 8, steps: 12 }), hoof)
      }
      eyes(c, h, 0.33, 0.44, 0.42, 0.48, { turn: 0.55, out: 0.07, lid: 0.2, pupil: [0.55, 0.62], soft: 2.2 }, { color: hoof, thick: 0.09, up: 0.0 })
      // whoever talks to somebody so far down does it with the lower lip
      c.mouth([0, -0.1, snout.front(0, -0.1) - 0.05], 0.52, b.one([0.08, -0.05, 0.03]), { thick: 0.06, open: 0.36 })
      for (const [x, y] of [[-0.12, 0.86], [0, 0.98], [0.13, 0.84]]) c.add(worm([[x, 0.7, -0.1], [x * 1.4, y, -0.32], [x * 2, y - 0.12, -0.55]], [0.11, 0.1, 0.015], { sides: 6 }), mane)
    }, neck)
    const lips = [-1, 1].map((k) => b.part([k * 0.26, -0.02, -1.08], (c) => { c.add(worm([[0, 0, 0], [k * 0.2, -0.4, -0.12], [k * 0.14, -0.95, 0], [k * 0.26, -1.25, -0.2], [k * 0.12, -1.3, -0.34]], [0.085, 0.075, 0.06, 0.05, 0.015], { sides: 7, steps: 12 }), pale(b.skin, 0.4)) }, head))
    if (b.young) head.scale.setScalar(1.35)
    const legs = [[-1, -0.2], [1, -0.2], [1, 1.9], [-1, 1.9]].map(([k, z]) => b.part([k * 0.66, 3.6, z], (c) => {
      c.add(worm([[0, 0, 0], [0, -1.5, z > 1 ? 0.16 : -0.08], [0, -3.2, 0]], [0.36, 0.2, 0.15], { sides: 9, steps: 9 }), b.skin).sole([0, -3.2, 0], (c) => c.add(loft([[-3.6, 0.23, 0.27, -0.05], [-3.5, 0.23, 0.27, -0.05], [-3.16, 0.16, 0.17, 0]], { soft: 2.3, sides: 11 }), hoof))
      if (pattern === 'stripes') for (const y of [-1.0, -1.45, -1.9]) c.add(loft([[y, 0.24 + y * 0.01, 0.24 + y * 0.01, z > 1 ? 0.14 : -0.06], [y + 0.16, 0.26, 0.26, z > 1 ? 0.12 : -0.05]], { soft: 2, sides: 10 }), mark)
    }, b.ground))
    let bow = 0
    return (m) => {
      const q = mood(m)
      step(legs, m, { late: AROUND })
      b.body.position.y = m.ride
      // it comes down to whoever it talks to
      bow += (m.say * 0.34 + q.low * 0.14 + q.shut * 0.12 - q.up * 0.1 - bow) * Math.min(1, m.seconds * 3)
      neck.rotation.set(-bow - 0.06 + Math.sin(m.phase * 2) * 0.04 * m.going - q.mad * 0.1, Math.sin(m.time * 0.35) * 0.12, Math.sin(m.time * 0.5) * 0.05)
      head.rotation.set(bow * 0.7 + m.say * Math.sin(m.time * 5) * 0.05, Math.sin(m.time * 0.45) * 0.3 * (1 - m.say), Math.sin(m.time * 0.8) * 0.06)
      lips.forEach((o, i) => o.rotation.set(-bow * 0.8 + Math.sin(m.time * 1.4 + i * 2) * 0.1 - m.say * Math.max(0, Math.sin(m.time * 4 + i * 2.6)) * 0.9 + q.mad * 0.4, 0, (i ? 1 : -1) * (q.up * 0.8 + m.say * 0.25 + Math.sin(m.time * 1.1 + i) * 0.06)))
    }
  },
}
