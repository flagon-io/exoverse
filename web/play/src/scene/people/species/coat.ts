import { block, deep, egg, hem, loft, paint, type Species, step } from './kit'
import { TRIPOD } from './gait'

/** One adult person with a ticket. Please do not count the eyes. */
export const coat: Species = {
  name: 'Trenchling', high: 6.6, wide: 1.4, skins: ['#e8b86a', '#b8a0d8', '#8ac8a0', '#d88a7a'],
  make(b) {
    const fur = b.one([[b.skin, b.dark, b.light], [b.dark, b.light, b.skin], [b.light, b.skin, b.dark]])
    b.part([0, 0, 0], (c) => {
      const cloth = [[0.72, 1.12, 0.92], [0.8, 1.18, 0.98], [2.2, 1.02, 0.84], [3.3, 1.12, 0.84], [4.2, 1.0, 0.72], [4.6, 0.72, 0.6], [4.7, 0.6, 0.54]] as [number, number, number][]
      c.add(loft(cloth, { sides: 24 }), b.wear).ink(hem(cloth[1], { sides: 24 }), [[0.14, 4.6, -0.6], [0.16, 3.3, -0.88], [0.14, 2.75, -0.88]], [[0.14, 1.7, -0.92], [0.16, 0.8, -1.02]])
      const belt = [[2.4, 1.05, 0.86], [2.44, 1.12, 0.92], [2.74, 1.13, 0.92], [2.78, 1.07, 0.86]] as [number, number, number][]
      c.add(loft(belt, { sides: 24 }), deep(b.wear, 0.75)).ink(hem(belt[1], { sides: 24 }), hem(belt[2], { sides: 24 })).add(block(0.34, 0.42, 0.12, [0.1, 2.6, -0.95]), paint('#ffd84a'))
      for (const k of [-1, 1]) c.add(loft([[4.3, 0.2, 0.12, -0.6, k * 0.52], [4.5, 0.34, 0.2, -0.52, k * 0.56], [5.0, 0.2, 0.3, -0.12, k * 0.78]], { soft: 2.5, sides: 12 }), deep(b.wear, 0.85))
      // sleeves without any hands in them
      c.arm([[-1.0, 4.1, 0], [-1.6, 3.4, 0], [-1.66, 2.5, -0.1], [-1.58, 2.0, -0.2]], 0.3, b.wear, { size: 0.01 })
      c.arm([[1.0, 4.1, 0], [1.5, 3.5, 0], [1.5, 2.9, -0.4], [1.36, 2.75, -0.86]], 0.3, b.wear, { size: 0.01 })
    })
    /** One of them: ears, and a face that has nothing to hide. */
    const mouse = (at: [number, number, number], r: number, color: typeof b.skin, lid: number, turn = 0) => b.part(at, (c) => {
      c.put({ turn: [0, 0, turn] }, () => {
        c.add(egg({ w: r, h: r * 0.86, d: r * 0.8, soft: 2.7, up: 2.5 }).solid(18, 12), color)
        for (const k of [-1, 1]) c.add(egg({ w: r * 0.42, h: r * 0.46, d: r * 0.14, y: r * 0.95, soft: 2.1, up: 2.1 }).solid(12, 8).map((g) => g.translate(k * r * 0.72, 0, 0)), color).add(egg({ w: r * 0.26, h: r * 0.28, d: r * 0.06, y: r * 0.93, z: -r * 0.12, soft: 2.1, up: 2.1 }).solid(10, 6).map((g) => g.translate(k * r * 0.72, 0, 0)), paint('#ff9aa8')).eye([k * r * 0.38, r * 0.14, -r * 0.82], r * 0.5, r * 0.62, { lid, skin: color })
        c.add(egg({ w: r * 0.13, h: r * 0.1, d: r * 0.12, y: -r * 0.2, z: -r * 0.86 }).solid(8, 6), paint('#ff7a8a')).mouth([0, -r * 0.44, -r * 0.78], r * 0.5, 0.15, { thick: 0.045 })
      })
    })
    const all = [mouse([0, 5.45, -0.08], b.some(0.68, 0.84), fur[0], 0), mouse([-0.02, 3.6, -0.92], 0.4, fur[1], 0.35, 0.08), mouse([-1.58, 1.72, -0.26], 0.34, fur[2], 0, Math.PI), mouse([0.06, 1.6, -0.98], 0.36, fur[2], 0.1, -0.1)]
    // four feet. It is a detail
    const legs = [-0.72, -0.26, 0.26, 0.72].map((x, i) => b.part([x, 0.8, i % 2 ? 0.1 : -0.1], (c) => { c.add(block(0.24, 0.6, 0.24, [0, -0.28, 0]), fur[i % 3]).sole([0, -0.58, 0], (c) => c.add(egg({ w: 0.2, h: 0.13, d: 0.32, y: -0.66, z: -0.1 }).solid(10, 6), fur[i % 3])) }, b.ground))
    b.spots = { hat: { on: all[0], at: [0, 0.6, 0], wide: 0.56 }, hand: { on: b.body, at: [1.36, 2.45, -1.0], wide: 0.3 } }
    return (m) => {
      step(legs, m, { late: TRIPOD })
      b.body.rotation.z = Math.sin(m.time * 1.1) * 0.03 + -m.lean * 0.07
      b.body.position.y = m.ride
      all[0].rotation.set(0, Math.sin(m.time * 0.6) * 0.25, Math.sin(m.time * 1.3) * 0.06)
      // the ones below look out when they think that nobody does
      all[1].position.z = -0.72 - 0.2 * Math.max(0, Math.min(1, Math.sin(m.time * 0.7) * 3))
      all[3].position.z = -0.84 - 0.16 * Math.max(0, Math.min(1, Math.sin(m.time * 0.9 + 2) * 3))
    }
  },
}
