import { ball, type Corner, deep, egg, hem, loft, pale, paint, type Species, worm } from '@/scene/people/species/kit'
import { crease, figure, stare, upon } from '@/scene/people/species/figure'

/** The nerves are on the outside, where they can be reached. Rubber gloves, rubber boots, and please don't shuffle on the carpet. */
export const nerve: Species = {
  name: 'Tizzik', high: 5.9, wide: 1.4, skins: ['#f0dfa8', '#ecd8a0', '#f2e4b8', '#e8d49c'],
  cloths: ['#e0708c', '#d86484', '#e88098'], things: ['mug', 'paper', 'lamp', 'watch'],
  make(b) {
    const f = figure(b, { hip: b.young ? 1.75 : 2.6, trunk: b.young ? 1.1 : 1.4, shoulders: b.some(0.36, 0.42), hips: b.some(0.29, 0.36), depth: 0.23, belly: b.old ? 0.6 : 0, stoop: b.some(0.9, 1.3), neck: 0.5, thick: 0.8, arm: 1.06, hand: 1.25, stance: 1.25 })
    const live = paint(b.one(['#6a4ab8', '#4a5cc4', '#8a44a8']))
    /** One of them, forked at its end. */
    const root = (c: Parameters<Parameters<typeof b.part>[1]>[0], way: Corner[], r: number) => c.add(worm(way, [r, r * 0.85, r * 0.7, r * 0.3], { sides: 6, steps: way.length * 4 }), live)
    f.trunk((c) => {
      // a vest, back to front, so that nothing rubs
      const r = [f.over(f.at(-0.08), 0.02), f.over(f.at(-0.05), 0.045), f.over(f.at(0.33), 0.035), f.over(f.at(0.67), 0.035), f.over(f.at(0.87), 0.035), f.over(f.at(0.9), 0.02)]
      f.wide(r)
      c.add(loft(r, { soft: 2.6, sides: 20 }), paint('#f4efe6')).ink(hem(r[1], { soft: 2.6 }))
      const on = (x: number, t: number, off = 0.012): Corner => { const y = f.at(t); const o = f.over(y, off); return [x, y, -o[2] * (1 - Math.min(0.97, Math.abs(x) / o[1]) ** 2.6) ** (1 / 2.6) + o[3]!] }
      for (const k of [-1, 1]) {
        c.add(worm([on(k * 0.2, 0.86, 0.05), on(k * 0.17, 1.02, 0.05), [k * 0.2, f.at(1.13), f.over(f.at(1.1))[3]!]], [0.06, 0.06], { sides: 6, steps: 6, flat: 0.5 }), paint('#f4efe6'))
        root(c, [on(k * 0.05, 1.16), on(k * 0.09, 1.02), on(k * 0.25, 0.97), on(k * 0.35, 0.99)], 0.03)
      }
      root(c, [on(0, 1.12), on(0.01, 1.0), on(-0.02, 0.94), on(0, 0.9)], 0.034)
      f.belt(c, b.wear, 0.02, { off: 0.06, high: 0.2 })
    })
    f.limbs({ sleeve: null, trousers: paint('#6c8a96'), feet: 'boot', shoes: b.wear, hand: b.wear })
    f.arms.forEach((o, i) => { const k = i ? 1 : -1; b.part([0, 0, 0], (c) => { root(c, [[k * 0.04, 0.07, -0.1], [k * 0.02, -0.2, -0.11], [-k * 0.04, -0.45, -0.1], [k * 0.02, -0.78, -0.09]], 0.034); root(c, [[k * 0.0, -0.3, -0.105], [k * 0.08, -0.42, -0.06], [k * 0.09, -0.6, 0]], 0.022); root(c, [[k * 0.1, 0.02, 0], [k * 0.11, -0.2, 0.03], [k * 0.08, -0.45, 0.06]], 0.024) }, o) })
    f.fores.forEach((o) => { const y = b.young ? -0.46 : -0.52; const s = 1; b.part([0, 0, 0], (c) => { c.add(loft([[y - 0.12, 0.09, 0.1], [y + 0.06, 0.12 * s, 0.13 * s], [y + 0.26, 0.15 * s, 0.16 * s], [y + 0.3, 0.17 * s, 0.18 * s], [y + 0.35, 0.16 * s, 0.17 * s], [y + 0.36, 0.09, 0.1]], { soft: 2.4, sides: 12 }), b.wear).ink(hem([y + 0.3, 0.175, 0.185], { soft: 2.4, sides: 12 })) }, o) })
    const h = egg({ w: 0.61, d: 0.6, h: 0.98, y: 1.0, soft: 2.6, up: 2.35, jaw: (s) => 0.98 - 0.24 * Math.max(0, -s) ** 1.2 })
    const head = f.head((c) => {
      c.add(h.solid(24, 14), b.skin)
      // wide open, all day. Everything is a bit much
      stare(c, h, { x: 0.265, y: 1.08, r: 0.295, pupil: 0.15, lid: 0.1, white: pale(b.skin, 0.8), brow: { color: live, w: 0.42, thick: 0.055, up: 0.11, tilt: -0.16 } })
      for (const k of [-1, 1]) {
        crease(c, h, [[k * 0.46, 0.76], [k * 0.29, 0.69], [k * 0.12, 0.75]], [[k * 0.4, 0.67], [k * 0.28, 0.63], [k * 0.17, 0.67]])
        root(c, [h.at(k * 0.18, 1.9, 0.01), h.at(k * 0.55, 1.66, 0.012), h.at(k * 0.95, 1.42, 0.012), h.at(k * 1.25, 1.02, 0.012), h.at(k * 1.1, 0.72, 0.012), h.at(k * 0.95, 0.5, 0.01)], 0.04)
        root(c, [h.at(k * 0.62, 1.63, 0.012), h.at(k * 0.42, 1.55, 0.012), h.at(k * 0.26, 1.58, 0.01)], 0.026)
        root(c, [h.at(k * 1.25, 1.02, 0.01), h.at(k * 1.7, 0.92, 0.012), h.at(k * 2.0, 0.66, 0.01)], 0.03)
        c.add(egg({ w: 0.08, h: 0.17, d: 0.13, y: 1.0, z: 0.1 }).solid(9, 7).map((g) => g.translate(k * 0.61, 0, 0)), b.skin)
      }
      c.add(worm([upon(h, 0, 1.0, -0.03), upon(h, 0.02, 0.8, 0.12), upon(h, 0.03, 0.7, 0.07)], [0.05, 0.085, 0.08], { sides: 7, steps: 6 }), deep(b.skin, 0.88))
      c.mouth([0, 0.4, 0], 0.5, -0.06, { thick: 0.05, open: 0.4, on: h, teeth: paint('#fffaf0') })
    }, b.young ? 0.72 : 0.68)
    // the loose ends, which know what the weather will do
    const many = b.young ? 6 : b.old ? 7 : 11
    const ends = Array.from({ length: many }, (_, i) => {
      const [a, t] = [i * 2.4, Math.sqrt((i + 0.5) / many)]
      const [x, z] = [Math.sin(a) * t * 0.42, -Math.cos(a) * t * 0.36 + 0.06]
      const l = (b.old ? 0.5 : 0.72) * b.some(0.8, 1.2)
      return b.part([x, 1.93 - t * t * 0.3, z], (c) => { const [u, v] = [x * 1.5, z * 1.3]; c.add(worm([[0, -0.06, 0], [u * 0.3, l * 0.5, v * 0.3], [u * 0.95, l, v * 0.8]], [0.055, 0.04, 0.03], { sides: 6, steps: 6 }), live).add(ball(0.13, 0.13, 0.13, [u * 0.95, l, v * 0.8], 8), pale(live, 0.6)) }, head)
    })
    return (m) => {
      const q = f.move(m, { stride: 0.5, sway: 0.03 })
      // jumps at nothing, every so often
      const jolt = Math.max(0, Math.sin(m.time * 0.8) * 30 - 29) + Math.max(0, Math.sin(m.time * 1.27 + 2) * 40 - 39)
      f.arms.forEach((o, i) => (o.rotation.z += (i ? 1 : -1) * (0.08 + jolt * 0.35)))
      ends.forEach((o, i) => { const a = i * 2.4; const w = 0.06 + jolt * 0.35 + q.up * 0.2; o.rotation.set(Math.sin(m.time * 2.1 + i) * w - Math.cos(a) * q.mad * 0.2, 0, Math.sin(m.time * 1.7 + i * 1.7) * w - Math.sin(a) * jolt * 0.3 + Math.sin(m.phase * 2 + i) * 0.1 * m.going) })
    }
  },
}
