import { type Corner, deep, egg, hem, loft, pale, slab, type Species, WHITE, worm, step } from '@/scene/people/species/kit'
import { TRIPOD } from '@/scene/people/species/gait'
import { arms, feelers, mood } from './kin'

/** Upright, in plates, with whiskers that arrive first. */
export const lobster: Species = {
  name: 'Brackan', high: 5.8, wide: 2.0, skins: ['#c9432f', '#2f5a8a', '#3a3f55', '#e08a3a', '#7a4a6a', '#4f8a8a'],
  cloths: ['#efe6d0', '#2a2438', '#7a2f3a', '#e0b04a'], things: ['book', 'paper', 'watch', 'case', 'cane'],
  make(b) {
    const soft = b.kind === 'soft'
    const shell = soft ? pale(b.skin, 0.62) : b.skin
    const under = pale(shell, 0.5)
    const speckled = b.roll() < 0.4
    const large = b.one([0, 1])
    b.part([0, 0, 0], (c) => {
      // plates like roof tiles, down to a fan to sit on
      const plates: [number, number, number, number][] = [[2.75, 0.94, 0.78, 0.12], [2.3, 0.88, 0.74, 0.18], [1.85, 0.8, 0.68, 0.28], [1.42, 0.7, 0.6, 0.42]]
      for (const [y, w, d, z] of plates) c.add(loft([[y - 0.18, w * 0.96, d * 0.96, z], [y - 0.12, w + 0.05, d + 0.05, z], [y + 0.34, w * 0.92, d * 0.9, z - 0.03], [y + 0.42, w * 0.8, d * 0.8, z - 0.04]], { soft: 2.3, sides: 20 }), shell).ink(hem([y - 0.12, w + 0.06, d + 0.06, z], { soft: 2.3 }))
      c.add(worm([[0, 1.5, 0.5], [0, 0.85, 0.75], [0, 0.42, 1.3]], [0.56, 0.42, 0.26], { sides: 11 }), shell)
      for (const [a, l] of [[-0.95, 0.7], [-0.48, 0.86], [0, 0.92], [0.48, 0.86], [0.95, 0.7]]) c.add(worm([[Math.sin(a) * 0.15, 0.4, 1.3], [Math.sin(a) * l * 0.7, 0.32, 1.35 + Math.cos(a) * l * 0.6], [Math.sin(a) * l, 0.2, 1.35 + Math.cos(a) * l]], [0.12, 0.27, 0.1], { sides: 7, steps: 5, flat: 0.4 }), shell)
      const h = egg({ w: 1.02, h: 1.0, d: 0.86, y: 3.5, z: 0.04, soft: 2.5, up: 2.4, jaw: (s) => 1 - 0.1 * s })
      c.add(h.solid(26, 14), shell).ink(Array.from({ length: 9 }, (_, i) => h.at(1.35, 4.15 - i * 0.16, 0.02)), Array.from({ length: 9 }, (_, i) => h.at(-1.35, 4.15 - i * 0.16, 0.02)))
      c.add(egg({ w: 0.66, h: 0.8, d: 0.3, y: 3.2, z: -0.62, soft: 2.6 }).solid(16, 11), under)
      if (speckled && !soft) for (let i = 0; i < 16; i++) { const p = h.at(1.5 + ((i * 0.618) % 1) * 3.3, 3.1 + ((i * 0.37) % 1) * 1.0, -0.05); c.add(egg({ w: 0.08, h: 0.08, d: 0.08 }).solid(6, 5).map((g) => g.translate(...p)), pale(shell, 0.6)) }
      // rank grows on one
      if (b.old || (!soft && !b.young && b.roll() < 0.4)) for (const [a, y, s] of [[2.0, 4.1, 0.3], [2.35, 3.8, 0.2], [2.2, 3.5, 0.24], ...(b.old ? [[4.2, 4.1, 0.26], [4.5, 3.6, 0.34], [3.8, 3.9, 0.2]] : [])]) { const p = h.at(a, y, -0.05); c.put({ x: p[0], y: p[1], z: p[2], turn: [0, -a, 0] }, () => c.add(loft([[0, s * 0.62, s * 0.62], [s * 0.7, s * 0.34, s * 0.34]], { soft: 2, sides: 8 }).map((g) => g.rotateX(-Math.PI / 2)), WHITE)) }
      if (soft) {
        const robe: [number, number, number, number][] = [[1.2, 1.12, 1.0, 0.18], [1.27, 1.14, 1.02, 0.18], [2.6, 1.1, 0.96, 0.1], [3.7, 1.1, 0.93, 0.04], [4.2, 0.82, 0.72, 0.02]]
        c.add(loft(robe, { soft: 2.4, gap: 0.3, thick: 0.06, sides: 24 }), b.wear).ink(hem(robe[1], { soft: 2.4, gap: 0.3 })).add(loft([[2.32, 1.14, 1.0, 0.12], [2.36, 1.18, 1.03, 0.12], [2.54, 1.18, 1.03, 0.11], [2.58, 1.12, 0.99, 0.1]], { soft: 2.4, sides: 24 }), b.trim)
      } else if (!b.young) {
        // two white tabs, and one is right
        for (const k of [-1, 1]) c.put({ x: k * 0.13, y: 3.95, z: -0.86, turn: [0.14, 0, k * 0.09] }, () => { const p: [number, number][] = [[-0.12, 0], [-0.17, -0.72], [0.17, -0.72], [0.12, 0]]; c.add(slab(p, -0.04, 0.05), WHITE).ink([...p, p[0]].map(([x, y]): Corner => [x, y, -0.05])) })
        const sash = Array.from({ length: 13 }, (_, i): Corner => { const t = i / 12; return h.at(-1.5 + t * 2.9, 4.15 - t * 1.35, 0.03) })
        c.add(worm(sash, [0.09, 0.09], { sides: 6, steps: 20, flat: 1.7 }), b.wear ?? b.trim)
      }
    })
    const legs = [-1, 1].flatMap((k) => [-0.35, 0.15, 0.6].map((z) => b.part([k * 0.55, 1.75, z], (c) => { c.add(worm([[0, 0, 0], [k * 0.62, -0.18, z * 0.4], [k * 0.7, -1.68, z * 0.75]], [0.17, 0.14, 0.05], { sides: 8, steps: 9 }), deep(shell, 0.78)) }, b.ground)))
    const claws = [-1, 1].map((k, i) => b.part([k * 1.0, 3.75, -0.12], (c) => {
      const s = (i === large ? 1.25 : 0.82) * (b.young ? 0.8 : 1)
      c.add(worm([[0, 0, 0], [k * 0.52, -0.5, 0.0], [k * 0.62, -0.98, -0.42]], [0.2, 0.17, 0.17], { sides: 9 }), soft ? b.wear : shell)
      c.put({ x: k * 0.62, y: -1.0, z: -0.48, turn: [0.75, k * 0.12, 0], size: s }, () => {
        c.add(egg({ w: 0.34, h: 0.52, d: 0.27, y: -0.42, soft: 2.4 }).solid(14, 10), shell)
        c.add(worm([[-k * 0.16, -0.7, 0], [-k * 0.22, -1.1, 0], [0.0, -1.42, 0]], [0.18, 0.16, 0.03], { sides: 8 }), shell).add(worm([[k * 0.2, -0.7, 0], [k * 0.3, -1.1, 0], [k * 0.08, -1.4, 0]], [0.17, 0.12, 0.03], { sides: 8 }), deep(shell, 0.8))
        if (i !== large) for (const y of [-0.12]) c.add(loft([[y - 0.12, 0.26, 0.24], [y, 0.28, 0.26]], { soft: 2, sides: 11 }), b.trim)
      })
    }))
    const small = [-1, 1].map((k) => b.part([k * 0.62, 2.95, -0.5], (c) => { c.arm([[0, 0, 0], [k * 0.2, -0.12, -0.3], [k * 0.02, -0.1, -0.52]], 0.08, under, { side: k, size: 0.42, fingers: 2, cuff: under }) }))
    const head = b.part([0, 4.3, -0.1], (c) => {
      const h = egg({ w: 0.72, h: 0.56, d: 0.64, y: 0.3, z: -0.05, soft: 2.5, up: 2.3 })
      c.add(h.solid(22, 12), shell).add(worm([[0, 0.78, -0.3], [0, 0.9, -0.7], [0, 0.86, -1.02]], [0.2, 0.13, 0.02], { sides: 8 }), shell)
      for (const k of [-1, 1]) {
        c.add(worm([[k * 0.36, 0.62, -0.35], [k * 0.46, 0.98, -0.44]], [0.12, 0.12], { sides: 8, steps: 2 }), under).add(egg({ w: 0.27, h: 0.29, d: 0.22, y: 1.12, z: -0.36 }).solid(12, 8).map((g) => g.translate(k * 0.48, 0, 0)), shell)
        c.eye([k * 0.48, 1.12, -0.62], k < 0 ? 0.47 : 0.43, k < 0 ? 0.5 : 0.47, { lid: 0.16, soft: 2.1 }).brow([k * 0.48, 1.46, -0.62], 0.46, 0, deep(shell, 0.4), 0.1)
        // a moustache, on behalf of the court
        c.add(worm([[k * 0.06, 0.2, h.front(0, 0.2) - 0.03], [k * 0.32, 0.12, h.front(0.3, 0.12) - 0.1], [k * 0.52, -0.22, -0.68]], [0.08, 0.1, 0.02], { sides: 7 }), under)
      }
      c.mouth([0.02, 0.0, h.front(0, 0.0) - 0.05], 0.42, b.one([-0.07, 0.03, -0.03]), { thick: 0.06, open: 0.36 })
      if (b.old) {
        // horsehair, or whatever has hair down there
        for (let i = 0; i < 7; i++) { const a = 1.3 + (i / 6) * 3.7; const [x, , z] = h.at(a, 0.3, 0.1); for (const y of [0.55, 0.25, -0.05]) c.add(loft([[y - 0.14, 0.13, 0.13, z, x], [y + 0.14, 0.13, 0.13, z, x]], { soft: 2, sides: 8 }), WHITE) }
        c.add(h.shell({ low: () => 0.5, off: 0.1, sides: 22, rows: 4 }), WHITE)
      }
    })
    if (b.young) head.scale.setScalar(1.25)
    const whiskers = [-1, 1].map((k) => b.part([k * 0.24, 0.55, -0.58], (c) => { c.add(worm([[0, 0, 0], [k * 0.4, 0.5, -0.5], [k * 0.95, 1.25, -0.2], [k * 1.5, 1.5, 0.7]], [0.075, 0.05, 0.035, 0.01], { sides: 6, steps: 13 }), deep(shell, 0.7)) }, head))
    b.spots.hand = { on: small[1], at: [0.0, -0.32, -0.6], wide: 0.17 }
    return (m) => {
      const q = mood(m)
      step(legs, m, { late: TRIPOD, lift: 0.16 })
      b.body.position.y = m.ride + Math.sin(m.time * 1.6) * 0.012
      b.body.rotation.z = -m.lean * 0.03
      arms(claws, m, { swing: 0.2, out: q.mad * 0.25 + q.up * 0.15 })
      claws.forEach((o) => (o.rotation.x += q.mad * 0.5))
      arms(small, m, { swing: 0.05 })
      head.rotation.set(q.shut * 0.18 - q.up * 0.12, Math.sin(m.time * 0.5) * 0.18, Math.sin(m.time * 0.8) * 0.04 + m.say * Math.sin(m.time * 4.4) * 0.05)
      feelers(whiskers, m, 0.8)
    }
  },
}
