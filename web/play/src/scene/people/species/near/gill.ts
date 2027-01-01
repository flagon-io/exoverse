import { ball, type Corner, deep, egg, INK, pale, paint, type Species, worm } from '@/scene/people/species/kit'
import { crease, figure, stare } from '@/scene/people/species/figure'

/** Breathes through the coat, which is cut for it. Keeps the register, and sighs in six places. */
export const gill: Species = {
  name: 'Brinnock', high: 5.4, wide: 1.5, skins: ['#f0a08c', '#ee9484', '#f2b09a', '#e88c88'],
  cloths: ['#56687a', '#4c5e74', '#607480'], things: ['book', 'paper', 'book', 'umbrella', 'mug'],
  make(b) {
    const f = figure(b, { hip: b.young ? 1.3 : 1.75, trunk: b.young ? 1.3 : 1.95, shoulders: b.some(0.4, 0.46), hips: b.some(0.5, 0.6), depth: 0.34, belly: b.some(0.2, 0.9), stoop: b.old ? 1.7 : b.some(0.9, 1.3), neck: 0.3, arm: 0.95, thick: 0.98, hand: 1.1, fingers: 4 })
    const [blush, feather] = [paint('#d8605c'), b.one(['#d04a5a', '#b8446a', '#e0683c'].map(paint))]
    const holes: [number, number][] = b.young ? [[-0.2, 0.62], [0.2, 0.62], [-0.22, 0.34], [0.22, 0.34]] : [[-0.21, 0.76], [0.21, 0.76], [-0.25, 0.51], [0.25, 0.51], [-0.28, 0.26], [0.28, 0.26]]
    const trunk = f.trunk((c) => {
      f.gown(c, b.wear, { to: f.at(-0.36), flare: 0.14, off: 0.06 })
      f.collar(c, paint('#f0e6d0'), { off: 0.06, high: 0.12 })
      c.ink([-0.3, 0, 0.25, 0.5, 0.75, 1, 1.12].map((t): Corner => [0, f.at(t), f.front(f.at(t), 0.08)]))
      for (const [x, t] of holes) {
        const y = f.at(t)
        const z = f.front(y, 0.06) + 0.03
        // hemmed by hand, all six
        c.add(ball(0.27, 0.24, 0.12, [x, y, z + 0.02], 12), deep(blush, 0.45))
        c.add(worm(Array.from({ length: 13 }, (_, i): Corner => { const a = (i / 12) * 6.283; return [x + Math.sin(a) * 0.135, y + Math.cos(a) * 0.12, z - 0.02] }), [0.032, 0.032], { sides: 6, steps: 24 }), pale(b.wear, 0.55))
      }
    })
    // they open and shut, the upper ones first
    const flaps = holes.map(([x, t]) => { const y = f.at(t); return b.part([x, y + 0.08, f.front(y, 0.06) - 0.02], (c) => c.add(ball(0.21, 0.19, 0.07, [0, -0.08, 0], 10), b.skin).ink([[-0.08, -0.1, -0.035], [0, -0.13, -0.04], [0.08, -0.1, -0.035]]), trunk) })
    f.limbs({ sleeve: b.wear, cuff: INK, trousers: deep(b.wear, 0.75), feet: 'boot', shoes: paint('#c8a050') })
    const h = egg({ w: 0.86, d: 0.7, h: 0.68, y: 0.7, soft: 2.4, up: 2.2, jaw: (s) => 1 - 0.06 * Math.max(0, s) })
    const head = f.head((c) => {
      c.add(h.solid(28, 13), b.skin)
      stare(c, h, { x: 0.42, y: 0.86, r: 0.225, pupil: 0.3, brow: { color: deep(b.skin, 0.55), w: 0.34, thick: 0.07, up: 0.06, tilt: -0.12 } })
      c.mouth([0, 0.44, 0], 0.92, 0.05, { thick: 0.05, open: 0.26, on: h })
      for (const k of [-1, 1]) { c.add(ball(0.28, 0.16, 0.05, [k * 0.55, 0.54, h.front(0.55, 0.54) - 0.005], 9), pale(blush, 0.3)); c.add(ball(0.05, 0.05, 0.03, [k * 0.07, 0.7, h.front(0, 0.7) - 0.005], 6), deep(b.skin, 0.55)) }
      // a belly of another color starts at the chin
      crease(c, h, [[-0.5, 0.2], [0, 0.13], [0.5, 0.2]])
      if (b.old) for (const k of [-1, 1]) crease(c, h, [[k * 0.62, 0.64], [k * 0.44, 0.58], [k * 0.28, 0.63]], [[k * 0.18, 1.2], [k * 0.34, 1.18]])
      if (!b.young && (b.old || b.roll() < 0.45)) { const s = 0.27; for (const k of [-1, 1]) c.ink(Array.from({ length: 21 }, (_, i): Corner => { const [x, y] = [k * 0.42 + Math.sin(i * 0.314) * s, 0.85 + Math.cos(i * 0.314) * s]; return [x, y, h.front(k * 0.42, 0.86) - 0.19] })); c.ink([[-0.16, 0.88, h.front(0, 0.88) - 0.09], [0, 0.92, h.front(0, 0.9) - 0.1], [0.16, 0.88, h.front(0, 0.88) - 0.09]]) }
      c.add(worm([[0, 1.34, -0.2], [0, 1.52, 0.1], [0, 1.3, 0.5], [0, 0.8, 0.74]], [0.02, 0.08, 0.08, 0.02], { sides: 7, steps: 10, flat: 0.4 }), feather)
    }, 0.86)
    // three on each side, for the air, and for show
    const size = b.young ? 0.72 : b.some(0.9, 1.25)
    const tufts = [-1, 1].flatMap((k) => [0, 1, 2].map((i) => b.part([k * 0.74, 0.98 - i * 0.28, 0.24], (c) => {
      const l = (0.95 - Math.abs(i - 0.6) * 0.12) * size
      const way = (t: number): Corner => [k * l * t, l * (0.34 - i * 0.3) * t + 0.12 * Math.sin(t * 3) * (1 - i * 0.6), 0.2 * t]
      c.add(worm([way(0), way(0.35), way(0.7), way(1)], [0.13, 0.1, 0.07, 0.02], { sides: 8, steps: 9 }), b.skin)
      for (let j = 0; j < 8; j++) for (const s of [-1, 1]) { const [x, y, z] = way(0.24 + j * 0.095); const r = 0.27 * Math.sin(0.7 + j * 0.27) * size; c.add(worm([[x, y, z], [x + k * r * 0.35, y + s * r * 0.75, z + 0.03], [x + k * r * 0.8, y + s * r, z + 0.05]], [0.045, 0.05, 0.012], { sides: 6, steps: 4 }), j % 2 ? deep(feather, 0.88) : feather) }
    }, head)))
    return (m) => {
      const q = f.move(m, { stride: 0.55, sway: 0.07 })
      const air = (late: number) => Math.max(0, Math.sin(m.time * 1.7 - late))
      flaps.forEach((o, i) => { o.rotation.x = -(0.1 + air(Math.floor(i / 2) * 0.55) * 0.8 + m.going * 0.2) })
      tufts.forEach((o, i) => { const k = i < 3 ? -1 : 1; o.rotation.set(0, k * (0.1 - air(i * 0.4) * 0.22 - q.up * 0.2), k * (q.up * 0.35 - q.low * 0.35 + Math.sin(m.time * 1.7 - (i % 3) * 0.6) * 0.07 + Math.sin(m.phase * 2 - i) * 0.08 * m.going)) })
    }
  },
}
