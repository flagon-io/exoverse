import { ball, block, type Corner, deep, INK, loft, type Lump, pale, paint, type Species, WHITE, step } from '@/scene/people/species/kit'
import { mood } from '@/scene/people/species/folk/kin'

/** Nineteen of them, doing an impression of one of you. The left foot is new. */
export const swarm: Species = {
  name: 'Tinkermite', high: 5.6, wide: 1.5, skins: ['#e8e2d4', '#c8dce0', '#e4d0c0', '#d4d8c4'],
  make(b) {
    const colors = ['#e0604c', '#4a90b8', '#e8b440', '#5aa87c'].map(paint)
    // where each of them stands, and how large it is. Head first
    const spots: [x: number, y: number, z: number, size: number][] = [
      [0, 4.9, 0, 1.15],
      [-0.42, 3.95, 0, 0.86], [0.42, 3.95, 0, 0.86], [0, 3.2, 0, 0.92], [-0.36, 2.52, 0, 0.72], [0.36, 2.52, 0, 0.72],
      [-1.08, 3.86, 0, 0.58], [-1.3, 3.24, 0.02, 0.54], [-1.38, 2.64, -0.12, 0.52], [-1.36, 2.06, -0.3, 0.56],
      [1.08, 3.86, 0, 0.58], [1.3, 3.24, 0.02, 0.54], [1.38, 2.64, -0.12, 0.52], [1.36, 2.06, -0.3, 0.56],
      [-0.42, 1.8, 0, 0.6], [-0.44, 1.16, 0.02, 0.56], [-0.46, 0.42, -0.1, 0.72],
      [0.42, 1.8, 0, 0.6], [0.44, 1.16, 0.02, 0.56], [0.46, 0.42, -0.1, 0.72],
    ]
    const one = (c: Lump, i: number, s: number) => {
      const own = i ? colors[(i * 7 + Math.floor(b.roll() * 2)) % 4] : colors[0]
      c.add(block(s * 0.86, s * 0.74, s * 0.76, [0, 0, 0], { sides: i ? 8 : 16, bevel: 0.09 * s }), i % 5 === 3 ? own : b.skin)
      if (!i) {
        // four eyes would have been an exaggeration
        c.add(block(0.92, 0.56, 0.1, [0, 0.06, -0.44], { sides: 14 }), deep(b.skin, 0.35))
        for (const k of [-1, 1]) c.eye([k * 0.22, 0.1, -0.52], 0.38, 0.4, { soft: 2.2, pupil: [0.4, 0.44], lid: 0.12, skin: deep(b.skin, 0.8) })
        c.mouth([0, -0.3, -0.455], 0.42, 0.08, { thick: 0.05, open: 0.3 })
      } else {
        const lit = i % 4 ? WHITE : pale(own, 0.75)
        c.add(ball(s * 0.42, s * 0.42, s * 0.12, [0, s * 0.04, -s * 0.38], 10), INK).add(ball(s * 0.33, s * 0.33, s * 0.14, [0, s * 0.04, -s * 0.395], 10), lit).add(ball(s * 0.13, s * 0.13, s * 0.08, [((i * 5) % 3 - 1) * s * 0.05, s * 0.04, -s * 0.46], 7), INK)
      }
      // feet that hold on to whoever is below
      if (i) for (const k of [-1, 1]) c.add(ball(s * 0.2, s * 0.22, s * 0.24, [k * s * 0.24, -s * 0.42, 0], 6), own)
      if (!i || i % 3 === 1) c.add(loft([[s * 0.36, 0.03, 0.03], [s * 0.56, 0.025, 0.025]], { soft: 2, sides: 5 }), INK).add(ball(s * 0.14, s * 0.14, s * 0.14, [0, s * 0.62, 0], 6), own)
      if (i === 16 && !b.old) c.add(block(s * 0.3, s * 0.2, 0.05, [s * 0.2, -s * 0.18, -s * 0.4], { sides: 4, bevel: 0.01 }), paint('#f0d060'))
    }
    const scale = b.young ? 1.04 : 1.12
    const all = spots.slice(0, 14).map(([x, y, z, s], i) => b.part([x, y, z], (c) => one(c, i, s * scale)))
    // three to a leg, and the lowest of them is the foot
    const legs = [14, 17].map((n) => b.part([spots[n][0], 2.2, 0], (c) => { for (const i of [n, n + 1, n + 2]) { const [x, y, z, s] = spots[i]; const draw = (to: Lump) => to.put({ x: x - spots[n][0], y: y - 2.2, z, turn: [0, (i % 3) * 0.16 - 0.16, 0] }, () => one(to, i, s * scale)); if (i === n + 2) c.sole([x - spots[n][0], y - 1.95, z], draw); else draw(c) } }, b.ground))
    // some are always late
    const late = all.map(() => b.roll())
    b.spots.hat = { on: all[0], at: [0, 0.42, 0], wide: 0.5 }
    b.spots.hand = { on: all[13], at: [0, -0.34, -0.12], wide: 0.3 }
    const turned = (p: Corner, around: Corner, a: number): Corner => { const [y, z] = [p[1] - around[1], p[2] - around[2]]; return [p[0], around[1] + y * Math.cos(a) - z * Math.sin(a), around[2] + y * Math.sin(a) + z * Math.cos(a)] }
    return (m) => {
      const q = mood(m)
      step(legs, m)
      all.forEach((o, i) => {
        const [x, y, z] = spots[i]
        const side = x < 0 ? 0 : Math.PI
        const p = m.phase - late[i] * 0.45
        let at: Corner = [x, y, z]
        if (i > 5) at = turned(at, [x, 4.0, 0], -Math.sin(p + side) * 0.5 * m.going + m.say * Math.max(0, Math.sin(m.time * 2.4 + side - late[i] * 0.6)) * 0.95)
        // every so often two of them lose count
        const slip = Math.max(0, Math.sin(m.time * (0.5 + late[i] * 0.4) + late[i] * 40) * 10 - 9.2)
        const start = q.up * (0.25 + late[i] * 0.35)
        o.position.set(at[0] * (1 + start * 0.5) + slip * 0.16 * (x < 0 ? -1 : 1), at[1] + m.ride + Math.abs(Math.cos(p)) * 0.05 * m.going + Math.sin(m.time * 1.8 - late[i]) * 0.012 + start * 0.16, at[2])
        o.rotation.set(0, Math.sin(m.time * 0.8 + late[i] * 9) * (i ? 0.16 : 0.25), Math.sin(m.time * 1.3 + late[i] * 20) * 0.05 + slip * 0.4)
      })
    }
  },
}
