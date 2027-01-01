import type * as T from 'three'
import { type Corner, deep, egg, hem, INK, loft, pale, paint, type Species, worm } from '@/scene/people/species/kit'
import { eyes, mood } from './kin'

/** Gas in a good skin, a net of stones to stay for dinner, and fringes that do the dishes. */
export const drift: Species = {
  name: 'Zephling', high: 7.2, wide: 1.8, skins: ['#e8a0b8', '#f0c07a', '#9aa8e0', '#c08ad0', '#8ad0c0', '#f09070'],
  cloths: ['#4a3a6a', '#8a3a4a', '#2f5a6a', '#6a5a3a'],
  make(b) {
    const form = b.one(['round', 'tall', 'ribbed'])
    const pattern = b.one(['stripes', 'cap', 'freckles', 'plain'])
    const mark = b.one([pale(b.skin, 0.6), deep(b.skin, 0.68)])
    const [w, tall] = form === 'tall' ? [1.12, 1.75] : form === 'ribbed' ? [1.38, 1.35] : [1.4, 1.42]
    const sag = b.old ? 0.86 : 1
    const mid = 5.2
    const h = egg({ w, h: tall * sag, d: w * 0.95, y: mid, soft: 2.05, up: 2.05, jaw: (s) => 1 - 0.18 * Math.max(0, -s) + (b.old ? 0.08 * Math.sin(s * 9) : 0) })
    const bag = b.part([0, 0, 0], (c) => {
      c.add(h.solid(30, 18), b.skin)
      if (form === 'ribbed') for (let i = 0; i < 8; i++) { const a = 0.39 + (i / 8) * Math.PI * 2; c.ink(Array.from({ length: 13 }, (_, j) => h.at(a, mid + tall * sag * 0.93 - (j / 12) * tall * sag * 1.86, 0.012))) }
      if (pattern === 'stripes') for (const s of [0.62, 0.3]) c.add(h.shell({ low: () => mid + tall * sag * (s - 0.07), high: () => mid + tall * sag * (s + 0.07), off: 0.02, sides: 30, rows: 2 }), mark)
      if (pattern === 'cap') c.add(h.shell({ low: (a) => mid + tall * sag * 0.48 + 0.12 * Math.sin(a * 6), off: 0.025, sides: 42, rows: 6 }), mark)
      if (pattern === 'freckles') for (let i = 0; i < 22; i++) { const a = i * 2.4; const y = mid + tall * sag * (0.25 + ((i * 0.37) % 1) * 0.6); const r = 0.07 + (i % 3) * 0.03; c.add(egg({ w: r, h: r, d: r }).solid(7, 5).map((g) => g.translate(...h.at(a, y, -r * 0.5))), mark) }
      // a seam on top, where one is filled
      c.add(worm([[0, mid + tall * sag * 0.97, 0], [0.03, mid + tall * sag + 0.18, 0.02], [0.12, mid + tall * sag + 0.3, 0.05]], [0.2, 0.1, 0.07], { sides: 8 }), deep(b.skin, 0.75))
      eyes(c, h, 0.42, mid - 0.12, 0.52, 0.56, { turn: 0.3, out: 0.08, lid: b.old ? 0.34 : 0.18, soft: 2.1 }, { color: deep(b.skin, 0.45), thick: 0.1, up: 0.06 })
      c.mouth([0, mid - 0.72, h.front(0, mid - 0.72) - 0.05], 0.52, b.one([0.08, -0.04, 0.03]), { thick: 0.065, open: 0.42 })
      for (const k of [-1, 1]) c.add(egg({ w: 0.15, h: 0.09, d: 0.04 }).solid(9, 6).map((g) => g.translate(...h.at(k * 0.72, mid - 0.5, -0.03))), mark)
      // the net, knotted by one's mother
      if (!b.young) {
        const n = 10
        for (let i = 0; i < n; i++) { const [a, z] = [(i / n) * Math.PI * 2 + 0.31, ((i + 1) / n) * Math.PI * 2 + 0.31]; const at = (t: number, y: number) => h.at(t, y, 0.03); const [y0, y1, y2] = [mid + tall * sag * 0.86, mid + tall * sag * 0.62, mid + tall * sag * 0.36]; c.ink([at(a, y0), at((a + z) / 2, y1), at(z, y0)], [at((a + z) / 2, y1), at(a, y2)], [at((a + z) / 2, y1), at(z, y2)]) }
        const y = mid - tall * sag * 0.72
        const ring = h.at(Math.PI / 2, y, 0.05)
        c.add(loft([[y - 0.1, ring[0], ring[0] * 0.95], [y - 0.05, ring[0] + 0.05, ring[0] * 0.95 + 0.05], [y + 0.12, ring[0] + 0.09, ring[0] * 0.95 + 0.09], [y + 0.17, ring[0] + 0.05, ring[0] * 0.95 + 0.05]], { soft: 2.05, sides: 26 }), b.wear).ink(hem([y - 0.05, ring[0] + 0.06, ring[0] * 0.95 + 0.06], { soft: 2.05 }))
      }
    })
    const foot = mid - tall * sag
    // promises, with a string on each
    const stones = Array.from({ length: b.young ? 1 : b.old ? 5 : 3 }, (_, i) => { const many = b.young ? 1 : b.old ? 5 : 3; const a = 0.9 + (i / many) * Math.PI * 2; const r = b.young ? 0 : 0.78; const l = b.some(1.0, 1.8); return b.part([Math.sin(a) * r, foot + 0.32, -Math.cos(a) * r], (c) => { c.add(worm([[0, 0, 0], [0, -l, 0]], [0.028, 0.028], { sides: 5, steps: 1 }), INK).add(egg({ w: 0.24, h: 0.2, d: 0.2, y: -l - 0.12, soft: 2.8, up: 2.6 }).solid(9, 6), b.one(['#8a8a92', '#a8927a', '#6a6a7a'].map(paint))).add(loft([[-l - 0.18, 0.25, 0.21], [-l - 0.12, 0.25, 0.21]], { soft: 2.8, sides: 9 }), b.wear) }, bag) })
    const fringe: T.Group[] = Array.from({ length: 5 }, (_, i) => { const a = 0.3 + (i / 5) * Math.PI * 2; const [s, t] = [Math.sin(a), -Math.cos(a)]; const l = 1.5 + (i % 2) * 0.5; return b.part([s * 0.38, foot + 0.22, t * 0.36], (c) => { c.add(worm([[0, 0, 0], [s * 0.15, -l * 0.35, t * 0.15], [s * 0.02, -l * 0.7, t * 0.02], [s * 0.2, -l, t * 0.2]], [0.17, 0.15, 0.1, 0.02], { sides: 7, steps: 10 }), i % 2 ? pale(b.skin, 0.4) : deep(b.skin, 0.8)) }, bag) })
    const hands = [-1, 1].map((k) => b.part([k * w * 0.72, mid - tall * sag * 0.62, -0.3], (c) => { c.add(worm([[0, 0, 0], [k * 0.45, -0.45, 0], [k * 0.55, -1.15, -0.2], [k * 0.36, -1.7, -0.5], [k * 0.5, -1.95, -0.72]], [0.14, 0.13, 0.11, 0.1, 0.02], { sides: 8, steps: 14 }), deep(b.skin, 0.85)).add(worm([[k * 0.4, -1.62, -0.44], [k * 0.22, -1.85, -0.66], [k * 0.28, -2.0, -0.78]], [0.08, 0.08, 0.02], { sides: 6 }), deep(b.skin, 0.85)) }, bag))
    // a small one comes along on a string
    const child = !b.young && !b.old && b.roll() < 0.3 ? b.part([w * 0.72 + 0.5, mid - tall * sag * 0.62 - 1.7, -0.65], (c) => { const top: Corner = [0.75, 2.4, 0.2]; c.add(worm([[0, 0, 0], [0.35, 1.0, 0.05], [top[0], top[1] - 0.35, top[2]]], [0.022, 0.022], { sides: 5, steps: 7 }), INK).add(egg({ w: 0.44, h: 0.46, d: 0.42, y: top[1], z: top[2] }).solid(16, 11).map((g) => g.translate(top[0], 0, 0)), pale(b.skin, 0.25)); for (const k of [-1, 1]) c.eye([top[0] + k * 0.14, top[1] + 0.02, top[2] - 0.44], 0.2, 0.22, { lid: 0.12 }); c.mouth([top[0], top[1] - 0.18, top[2] - 0.43], 0.16, 0.1, { thick: 0.035 }) }, bag) : null
    if (b.young) for (const o of [...stones]) o.position.y += 0.1
    return (m) => {
      const q = mood(m)
      // up a little with every good idea
      bag.position.y = -0.55 + Math.sin(m.time * 0.9) * 0.14 + q.up * 0.5 - q.shut * 0.4 - q.low * 0.3 + (b.old ? -0.15 : 0)
      bag.rotation.set(-m.going * 0.16 + Math.sin(m.time * 0.7) * 0.02, 0, Math.sin(m.time * 0.6) * 0.04)
      const s = 1 + Math.sin(m.time * 1.2) * 0.012 + q.up * 0.08 + q.mad * 0.07 - q.shut * 0.05
      bag.scale.set(s, 1 + (1 - s) * 0.3, s)
      stones.forEach((o, i) => o.rotation.set(m.going * 0.3 + Math.sin(m.time * 1.3 + i * 2) * 0.05, 0, Math.cos(m.time * 1.1 + i * 2) * 0.05))
      fringe.forEach((o, i) => o.rotation.set(m.going * 0.5 + Math.sin(m.time * 1.6 + i * 1.3) * 0.12, 0, Math.cos(m.time * 1.4 + i * 1.3) * 0.12))
      hands.forEach((o, i) => o.rotation.set(m.going * 0.2 + Math.sin(m.time * 1.1 + i * 2) * 0.05 + m.say * Math.max(0, Math.sin(m.time * 4 + i * 2.5)) * 0.7, 0, (i ? 1 : -1) * (0.05 + q.up * 0.4 + m.say * 0.1)))
      child?.rotation.set(m.going * 0.4 + Math.sin(m.time * 0.8) * 0.06, 0, Math.sin(m.time * 0.65) * 0.12)
    }
  },
}
