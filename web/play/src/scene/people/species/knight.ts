import type * as T from 'three'
import { block, type Corner, egg, hem, INK, loft, type Lump, paint, plate, slab, type Species, step, worm } from './kit'

/** What a whole wall of them does at once. wall: both gloves on the stones, and leans out to see better. cheer: both arms up, and not a sound. Whatever they lean on stands somewhere else then. */
export type Pose = 'wall' | 'cheer'
export const pose = (who: { root: T.Object3D }, how: Pose | null) => void (who.root.userData.pose = how)

/** A tin with somebody in it, and a sun on the front that would like to sleep in. */
export const knight: Species = {
  name: 'Clankard', high: 7.6, wide: 1.8, skins: ['#c3b8a8', '#a8b4c3', '#d0a860'],
  make(b) {
    // the one who writes the log: a visor that opens, a quill where others have a plume, and ink on one glove
    const log = b.kind === 'log'
    const sun = paint(b.one(['#ffd23f', '#e8eef4', '#ff9a5a', '#8fd6e8']))
    const plume = b.some(0.6, 1.35)
    const rays = b.one([9, 6, 12])
    b.part([0, 0, 0], (c) => {
      const coat = [[1.2, 1.18, 0.9], [1.28, 1.22, 0.94], [2.4, 1.02, 0.78], [3.3, 1.08, 0.8], [4.1, 0.96, 0.7], [4.4, 0.6, 0.5]] as [number, number, number][]
      c.add(loft(coat, { sides: 24 }), b.wear).ink(hem(coat[1], { sides: 24 }))
      const belt = [[2.22, 1.04, 0.8], [2.26, 1.12, 0.87], [2.5, 1.11, 0.86], [2.54, 1.03, 0.79]] as [number, number, number][]
      c.add(loft(belt, { sides: 24 }), paint('#5e3727')).ink(hem(belt[2], { sides: 24 })).add(block(0.36, 0.36, 0.12, [0, 2.38, -0.9]), sun)
      const z = -0.86
      for (let i = 0; i < rays; i++) { const a = (i / rays) * Math.PI * 2; c.put({ x: 0, y: 3.4, z, turn: [0, 0, a] }, () => c.add(slab([[-0.13, 0.42], [0.13, 0.42], [0, 0.72]], -0.01, 0.1), sun)) }
      c.add(plate(0.86, 0.86, [0, 3.4, z - 0.03], { soft: 2, deep: 0.14 }), sun).ink(Array.from({ length: 21 }, (_, i) => [Math.sin(i * 0.314) * 0.43, 3.4 + Math.cos(i * 0.314) * 0.43, z - 0.04]))
      for (const k of [-1, 1]) c.ink([[k * 0.28, 3.46, z - 0.045], [k * 0.18, 3.4, z - 0.045], [k * 0.08, 3.46, z - 0.045]])
      c.ink([[-0.08, 3.22, z - 0.045], [0.08, 3.22, z - 0.045]])
      for (const k of [-1, 1]) {
        c.add(egg({ w: 0.6, h: 0.42, d: 0.56, y: 4.12, soft: 2.6 }).solid(16, 10).map((g) => g.translate(k * 1.16, 0, 0)), b.skin).add(egg({ w: 0.46, h: 0.3, d: 0.42, y: 4.42, soft: 2.6 }).solid(14, 8).map((g) => g.translate(k * 1.04, 0, 0)), b.skin)
      }
    })
    // three pairs of arms, of which it has one on
    const arms = (way: (k: number) => Corner[], turn: number[] | null, more?: (c: Lump) => void) => b.part([0, 0, 0], (c) => {
      for (const k of [-1, 1]) {
        if (!turn) { c.arm(way(k), 0.25, b.dark, { side: k, size: 1.05, hand: b.skin, cuff: b.skin }); continue }
        // a hand hangs down by itself. These go on where the arm goes
        const [x, y, z] = way(k).at(-1)!
        c.add(worm(way(k), [0.2, 0.25, 0.24, 0.25], { sides: 10 }), b.dark)
        c.put({ x, y, z, turn: [turn[0], k * turn[1], k * turn[2]] }, () => { c.add(loft([[-0.12, 0.31, 0.31], [0.1, 0.31, 0.31], [0.12, 0.25, 0.25]], { soft: 2.4, sides: 12 }), b.skin); c.hand([0, -0.05, 0], 1.05, b.skin, k) })
      }
      more?.(c)
    })
    const down = arms((k) => [[k * 1.0, 4.0, 0], [k * 1.42, 3.4, 0.05], [k * 1.5, 2.8, -0.15], [k * 1.4, 2.5, -0.4]], null, (c) => {
      // nobody has ever got it out again
      if (log) return void c.spots(5, (i) => ({ at: ([[1.42, 2.2, -0.68], [1.3, 2.0, -0.66], [1.52, 2.02, -0.62], [1.4, 1.84, -0.6], [1.66, 2.24, -0.5]] as Corner[])[i], turn: [0.15, -(i === 4 ? 0.9 : 0), 0] }), 0.24, paint('#2f3f7a'))
      // and something long to lean on
      c.add(loft([[0, 0.1, 0.1, -0.52, 1.5], [8.2, 0.1, 0.1, -0.52, 1.5]], { soft: 2, sides: 8 }), paint('#7a4a34')).add(loft([[7.9, 0.2, 0.14, -0.52, 1.5], [8.35, 0.4, 0.1, -0.52, 1.5], [9.3, 0.02, 0.02, -0.52, 1.5]], { soft: 2, sides: 4 }).map((g) => { const f = g.toNonIndexed(); f.computeVertexNormals(); return f }), b.skin)
    })
    const posed: Partial<Record<Pose, T.Group>> = {}
    const poses: Record<Pose, (k: number) => Corner[]> = {
      wall: (k) => [[k * 1.0, 4.0, 0], [k * 1.46, 3.5, -0.4], [k * 1.4, 3.42, -1.1], [k * 1.02, 3.62, -1.7]],
      cheer: (k) => [[k * 1.0, 4.05, 0], [k * 1.6, 4.5, -0.1], [k * 1.86, 5.4, -0.2], [k * 1.72, 6.3, -0.25]],
    }
    let on: Pose | null = null
    const takes = (how: Pose | null) => {
      if (how === on) return
      on = how
      if (how) posed[how] ??= arms(poses[how], how === 'wall' ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI - 0.15])
      down.visible = !how
      for (const p of ['wall', 'cheer'] as const) if (posed[p]) posed[p].visible = p === how
    }
    const head = b.part([0, 4.4, 0], (c) => {
      // a bucket, more or less
      const can = [[0, 0.7, 0.68], [0.06, 0.82, 0.8], [0.8, 0.94, 0.9], [1.7, 0.92, 0.88], [2.1, 0.76, 0.72], [2.26, 0.4, 0.4]] as [number, number, number][]
      c.add(loft(can, { soft: 2.5, sides: 26 }), b.skin).ink(hem([1.62, 0.93, 0.89], { soft: 2.5, sides: 26 }), hem(can[1], { soft: 2.5, sides: 26 }))
      c.add(slab(log ? [[-0.54, 0.24], [0.54, 0.24], [0.66, 0.9], [0.74, 1.5], [-0.74, 1.5], [-0.66, 0.9]] : [[-0.72, 0.98], [0.72, 0.98], [0.76, 1.48], [-0.76, 1.48]], -0.93, 0.36), INK)
      for (const k of [-1, 1]) c.add(plate(0.36, 0.4, [k * 0.34, 1.24, -0.95], { soft: 2.6, deep: 0.04 }), paint('#ffe9a0'))
      c.pupils.add([-1, 1].flatMap((k) => plate(0.15, 0.22, [k * 0.34, 1.22, -0.965], { deep: 0.02, sides: 12 })), INK)
      c.lids.add([-1, 1].flatMap((k) => plate(0.38, 0.42, [k * 0.34, 1.24, -0.97], { soft: 2.6, deep: 0.02 })), INK)
      if (log) {
        // somebody is in there after all, and has seen a lot
        c.ink([[-0.3, 0.62, -0.955], [-0.12, 0.54, -0.96], [0.12, 0.54, -0.96], [0.3, 0.62, -0.955]].map(([x, y, z]): Corner => [x, y, z]))
        c.add(worm([[-0.28, 0.62, -0.95], [0, 0.53, -0.955], [0.28, 0.62, -0.95]], [0.035, 0.05, 0.035], { sides: 6 }), paint('#ffe9a0'))
        // and a quill, for the next line
        c.put({ x: 0.62, y: 1.9, z: 0.1, turn: [0.35, 0, -0.35] }, () => c.add(worm([[0, -0.5, 0], [0, 0.4, 0]], [0.05, 0.05], { sides: 7 }), paint('#fffdf4')).add(slab([[0, 0.2], [0.34, 0.7], [0.4, 1.4], [0.12, 2.3], [-0.1, 1.9], [-0.2, 1.1]], -0.03, 0.06), b.wear).ink([[0, 0.2, -0.04], [0.1, 1.2, -0.04], [0.1, 2.1, -0.04]]))
        return
      }
      c.add(block(0.16, 1.5, 0.16, [0, 0.86, -0.93]), b.dark)
      for (const x of [-0.5, -0.32, 0.32, 0.5]) c.add(slab([[x - 0.045, 0.26], [x + 0.045, 0.26], [x + 0.045, 0.68], [x - 0.045, 0.68]], -0.92 + Math.abs(x) * 0.1, 0.08), INK)
      c.add(worm([[0, 2.2, -0.1], [0, 2.2 + 0.75 * plume, 0.1], [0, 2.2 + 0.75 * plume, 0.85], [0, 2.2, 1.45], [0, 2.2 - 0.6 * plume, 1.5]], [0.14, 0.34, 0.4, 0.3, 0.04], { sides: 9 }), b.wear)
    })
    // hangs on two pins, and goes up when there is something to say
    const visor = log && b.part([0, 1.25, 0], (c) => {
      const front = (rows: [number, number, number][]) => loft(rows.map(([y, w, d]) => [y - 1.25, w, d]), { soft: 2.5, sides: 18, gap: 1.75, thick: 0.05 }).map((g) => g.rotateY(Math.PI))
      c.add(front([[0.2, 0.94, 1.1], [0.6, 1.0, 1.18], [1.0, 1.02, 1.12]]), b.skin).add(front([[1.46, 1.02, 1.08], [1.66, 0.99, 0.98]]), b.skin)
      c.add(block(0.14, 1.36, 0.1, [0, -0.3, -1.13]), b.dark)
      for (const x of [-0.5, -0.3, 0.3, 0.5]) c.add(slab([[x - 0.045, -0.88], [x + 0.045, -0.88], [x + 0.045, -0.46], [x - 0.045, -0.46]], -1.18 + Math.abs(x) * 0.16, 0.08), INK)
      for (const k of [-1, 1]) c.add(block(0.14, 0.3, 0.3, [k * 0.98, 0, 0], { soft: 2, sides: 12 }), b.dark)
    }, head)
    let open = 0
    const legs = [-0.46, 0.46].map((x) => b.part([x, 1.6, 0], (c) => { c.add(loft([[-1.2, 0.3, 0.32], [-0.7, 0.28, 0.3], [0, 0.33, 0.34]], { sides: 14 }), b.dark).add(egg({ w: 0.36, h: 0.26, d: 0.3, y: -0.6, z: -0.14 }).solid(12, 8), b.skin); c.shoe([0, -1.18, 0], 1.14, b.skin, b.dark) }, b.ground))
    return (m) => {
      step(legs, m)
      const how = (b.ground.parent?.userData.pose as Pose | null | undefined) ?? null
      takes(how)
      if (visor) { open += ((m.say > 0.3 ? 1 : 0) - open) * Math.min(1, m.seconds * 9); visor.rotation.x = open * 1.25 }
      b.body.position.y = m.ride
      b.body.rotation.x = how === 'wall' ? -0.16 : 0
      if (how === 'cheer') { const up = Math.abs(Math.sin(m.time * 7)); b.body.position.y += up * 0.16; posed.cheer!.rotation.z = Math.sin(m.time * 7) * 0.05 }
      b.body.rotation.z = -m.lean * 0.06
      head.rotation.set(m.say * Math.sin(m.time * 11) * 0.06, Math.sin(m.time * 0.5) * 0.35, Math.sin(m.time * 0.7) * 0.05)
      head.position.y = 4.4 + m.say * Math.abs(Math.sin(m.time * 9)) * 0.1
    }
  },
}
