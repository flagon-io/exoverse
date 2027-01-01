/**
 * The large ones, for whoever places them. What they look like is in species/large.ts, and everybody smaller is in aliens.ts.
 *
 *   giant(kind, { seed?, skin?, ground?, landed?, light? }): Giant
 *     kind: constance, deputy (big: 12 to 13 feet, and they still use the street), nine, lunch, bulbs, slacks (huge: 26 to 41 feet, next to buildings), tuesday (vast: 128 feet, and part of the horizon)
 *     ground: how high the land is at a place in the world, for feet on a slope. landed: called with where a foot has come down and how large it is, for dust and a thud
 *     light: from far away. One shape that doesn't move its feet
 *
 *   Everything an Alien has: root, high, wide, tick(seconds, speed, talking), feel(), look(), dispose(). Move and turn its root as with anybody else, along -z of it,
 *   and call tick() after that: the feet stay in the world where they were put, and it takes a step once it has gone too far from them.
 *
 *   name, size ('big', 'huge', 'vast') and says: what one reads about it, and the lines it has.
 *   foot: feet that it covers, as a box on the ground around its root before it is turned, w across by d along.
 *   under: how high one can be and still walk under it, between its legs. 0 if one can't.
 *   push(x, z, y, wide): where one ends up who stands there with their feet at y. It goes around legs that are there right now, and lets one walk under the rest. Takes what `pushes` in towns.ts wants.
 *   deck(x, z): how high there is something to stand on at that place, any number of them. Takes what `decks` in towns.ts wants.
 *
 *     const g = giant('slacks'); g.root.position.set(40, land.height(40, 90), 90); scene.add(g.root)
 *     s.pushes.push(g.push); s.decks.push(g.deck); s.turns.push((seconds) => g.tick(seconds, 0, false))
 */
import * as T from 'three'
import type { Feeling } from '@/rules/people/faces'
import { dice } from '@/rules/base/rough'
import { type Alien, type Build, build, type Corner, type Motion } from '@/scene/people/species/kit'
import { type Large, LARGE, type LargeKind, type Sway } from '@/scene/people/species/large'

export type GiantKind = keyof typeof LARGE
export const GIANTS: Record<GiantKind, LargeKind> = LARGE
export type Giant = Alien & {
  kind: GiantKind; name: string; size: LargeKind['size']; says: readonly string[]; face: Feeling
  foot: { w: number; d: number }; under: number
  push: (x: number, z: number, y: number, wide: number) => [x: number, z: number]
  deck: (x: number, z: number) => readonly number[]
  /** Where its feet are in the world, and whether they stand. */ feet: () => { x: number; y: number; z: number; down: boolean }[]
}
type Options = { seed?: number; skin?: string; ground?: (x: number, z: number) => number; landed?: (x: number, z: number, wide: number) => void; light?: boolean }
const DOWN = new T.Vector3(0, -1, 0)

export function giant(kind: GiantKind, { seed = 0, skin, ground, landed, light = false }: Options = {}): Giant {
  const k = GIANTS[kind]
  const roll = dice(seed * 77 + kind.length * 13 + kind.charCodeAt(0))
  const [blocks, decks]: [Large['blocks'], Large['decks']] = [[], []]
  const legs: { leg: T.Group; foot: T.Group; hip: Corner; home: T.Vector3; r: number; high: number; /** In the world: where it stands, where it came from and where it goes. */ at: T.Vector3; from: T.Vector3; to: T.Vector3; /** How far a step is, or -1 while it stands. */ t: number; takes: number }[] = []
  const root = () => a.root
  const [v, w, was, way] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]
  /** Whether it has a place yet: the first time its feet are just there. */
  let placed = false
  const walk = (b: Build): Large['walk'] => (all, { stride, lift, takes }) => {
    for (const l of all) {
      const leg = b.part(l.hip, (c) => l.leg(c, l.hip[1]), b.ground)
      const foot = b.part([l.foot[0], 0, l.foot[1]], (c) => l.shoe(c), b.ground)
      legs.push({ leg, foot, hip: l.hip, home: new T.Vector3(l.foot[0], 0, l.foot[1]), r: l.r, high: l.hip[1], at: new T.Vector3(), from: new T.Vector3(), to: new T.Vector3(), t: -1, takes })
      blocks.push({ on: foot, x: 0, z: 0, r: l.r, high: l.hip[1] })
    }
    // what follows the feet: a weight on a spring
    const [now, fast]: [Sway, Sway] = [{ x: 0, z: 0, drop: 0 }, { x: 0, z: 0, drop: 0 }]
    const place = (l: (typeof legs)[number]) => {
      // legs reach from a hip to wherever the foot is
      const p = b.ground.worldToLocal(v.copy(l.at))
      l.foot.position.copy(p)
      // and a hip goes where the body goes
      l.leg.position.set(l.hip[0] + now.x * 0.6, l.hip[1] + now.drop * 0.5, l.hip[2] + now.z * 0.4)
      w.copy(p).sub(l.leg.position)
      const long = w.length()
      l.leg.quaternion.setFromUnitVectors(DOWN, w.divideScalar(long))
      l.leg.scale.set(1, long / l.high, 1)
    }
    return (m: Motion) => {
      if (!placed) return now
      const seconds = Math.min(0.1, m.seconds)
      way.copy(root().position).sub(was)
      const gone = way.length()
      if (gone > stride * 3) for (const l of legs) l.t = -1, l.at.copy(aim(b, l, 0))
      const pace = seconds ? gone / seconds : 0
      if (gone > 1e-5) way.divideScalar(gone); else way.set(0, 0, 0)
      was.copy(root().position)
      let air = legs.filter((l) => l.t >= 0).length
      const most = Math.max(1, Math.floor(legs.length * 0.4))
      // whoever is furthest behind goes first
      const next = legs.filter((l) => l.t < 0).map((l) => ({ l, d: aim(b, l, 0).distanceTo(l.at) })).sort((p, q) => q.d - p.d)
      for (const { l, d } of next) {
        if (air >= most || d < (pace > 0.3 ? stride * 0.42 : Math.max(0.25, stride * 0.12))) break
        const i = legs.indexOf(l)
        // not both of a pair, and nobody next to one that is in the air
        if (legs.length > 2 && [i ^ 1, i - 2, i + 2].some((n) => legs[n] && legs[n].t >= 0)) continue
        l.t = 0
        l.from.copy(l.at)
        air++
      }
      let mid = 0
      for (const l of legs) {
        if (l.t >= 0) {
          const long = Math.min(l.takes, pace > 0.3 ? (stride / pace) * 0.62 : l.takes)
          l.t = Math.min(1, l.t + seconds / long)
          // it aims at where it will be needed, for as long as it is up there
          l.to.copy(aim(b, l, pace > 0.3 ? stride * 0.42 + pace * long * (1 - l.t) : 0))
          const t = l.t * l.t * (3 - 2 * l.t)
          l.at.lerpVectors(l.from, l.to, t)
          l.at.y += Math.sin(Math.PI * Math.min(1, l.t * 1.05)) ** 0.8 * lift || 0
          if (l.t >= 1) { l.t = -1; l.at.copy(l.to); fast.drop -= Math.min(6, lift * 1.6) * (2 / Math.max(2, legs.length)); landed?.(l.at.x, l.at.z, l.r) }
        } else mid += l.home.x / legs.length
        place(l)
      }
      // over the leg that stands, and always a little late
      for (const [n, to, stiff, soft] of [['x', mid, 16, 3.6], ['z', -Math.min(1, pace * 0.08), 14, 4], ['drop', 0, 60, 8]] as const) {
        fast[n] += ((to - now[n]) * stiff - fast[n] * soft) * seconds
        now[n] += fast[n] * seconds
      }
      return now
    }
  }
  /** Where a foot belongs, on the ground, and so far ahead. */
  const aim = (b: Build, l: (typeof legs)[number], ahead: number) => { const p = b.ground.localToWorld(v.copy(l.home)).addScaledVector(way, ahead); p.y = ground ? ground(p.x, p.z) : root().position.y; return p }
  let kit: Build | null = null
  const a = build({ name: k.name, high: k.high, wide: k.wide, skins: k.skins, make(b) { kit = b; return k.make(Object.assign(b, { blocks, decks, walk: walk(b) })) } }, { skin: skin ?? k.skins[seed % k.skins.length], wear: k.wear, roll, rest: k.face, slow: { big: 1.25, huge: 1.8, vast: 5 }[k.size], light })
  const at = new T.Vector3()
  const box = new T.Box3()
  for (const l of legs) for (const s of [-1, 1]) box.expandByPoint(at.set(l.home.x + s * l.r, 0, l.home.z + s * l.r))
  for (const o of blocks) if (!o.low) for (const s of [-1, 1]) box.expandByPoint(at.copy(light ? at.set(0, 0, 0) : o.on.position).add(w.set(o.x + s * o.r, 0, o.z + s * o.r)))
  const size = box.getSize(new T.Vector3())
  const over = blocks.filter((o) => o.low !== undefined).map((o) => o.on.position.y + o.low!)
  const tick = a.tick
  return Object.assign(a, {
    kind, name: k.name, size: k.size, says: k.says, face: k.face, foot: { w: size.x, d: size.z }, under: over.length ? Math.max(0, Math.min(...over)) : 0,
    tick(seconds: number, speed: number, talking: boolean) {
      if (!placed && kit) { placed = true; was.copy(a.root.position); for (const l of legs) l.at.copy(aim(kit, l, 0)) }
      tick(seconds, speed, talking)
    },
    feet: () => legs.map(({ at: { x, y, z }, t }) => ({ x, y, z, down: t < 0 })),
    push(x: number, z: number, y: number, wide: number): [number, number] {
      for (const o of blocks) {
        o.on.localToWorld(at.set(o.x, 0, o.z))
        // a foot in the air is still a foot, and what is over one's head isn't in the way
        const floor = o.low === undefined ? a.root.position.y - 2 : at.y + o.low
        if (y > at.y + o.high || y + 6 < floor) continue
        const [dx, dz] = [x - at.x, z - at.z]
        const [d, r] = [Math.hypot(dx, dz), o.r + wide]
        if (d < r) [x, z] = d > 0.001 ? [at.x + (dx / d) * r, at.z + (dz / d) * r] : [at.x + r, at.z]
      }
      return [x, z]
    },
    deck(x: number, z: number) {
      const found: number[] = []
      for (const o of decks) {
        o.on.worldToLocal(at.set(x, o.on.getWorldPosition(w).y, z))
        const [dx, dz] = [at.x - o.x, at.z - o.z]
        if (Math.abs(dx) < o.w / 2 && Math.abs(dz) < o.d / 2) found.push(w.y + o.y - dz * (o.slope ?? 0))
      }
      return found
    },
  })
}
