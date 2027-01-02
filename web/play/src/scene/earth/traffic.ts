/** Life in the streets around the player: cars that keep to their lanes and stop for people, and people out for a walk or a run. */
import { type PerspectiveCamera, type Scene, Vector3 } from 'three'
import { block, type Car, CARS, pace, parked } from '@/rules/play/drive'
import type { Point } from '@/rules/home/plan'
import { lightTime } from '@/rules/earth/signals'
import { go, type Goer, type Halt, setOff, somewhere, type Thing, turnBack } from '@/rules/earth/roads'
import { air, deckOver, footing, movingWalk } from '@/rules/play/walk'
import { aLine, type Balloon, balloon } from '@/scene/people/bubble'
import type { Neighborhood, Rig } from './neighborhood'
import { buildPerson, cutFor, type Person } from '@/scene/people/person'

const DRIVERS = 14
const WALKERS = 10
const NEAR = 560 // feet; nobody turns up closer than this, where it would be seen
const FAR = 1150
const GONE = 1350
// people are small: from here on they are a few dots, and nobody sees one come or go
const DOT = 1300
const LOST = 2400 // that far off they go, whether somebody looks that way or not
/** Feet within which something in the way matters to a driver, to either side. */
const ROUND = 120
/** Feet within which a walker moves in every picture, and twice as far off in every second one, and so on: a step is smaller than a dot there. */
const LIVELY = 110
/** Out of sight only the shadow of somebody close by can be seen. */
const SHADOW = 60
type Driver = { g: Goer; car: Car; rig: Rig }
type Walker = { g: Goer; person: Person; /** What it says, and for how much longer; or how long it keeps quiet. */ says?: Balloon; loud?: boolean; left: number; age: number; yaw: number; high: number; /** Seconds until it may turn back again. */ back: number; /** Seconds that its arms and legs haven't moved for, and the pictures since. */ owed: number; still: number }
export type Player = { x: number; y: number; z: number; car: Car | null }
export type Traffic = {
  tick: (me: Player, seconds: number) => void
  /** The middle of the world has moved. */
  shift: (by: Point) => void
  /** The closest car, for its noise; blocked: how long it has waited for the player to get out of the way. */
  nearest: () => { far: number; speed: number; blocked: number } | null
  /** Takes over the car next to someone; its driver goes on by foot. */
  take: (x: number, z: number, within: number) => Car | null
  within: (x: number, z: number, within: number) => boolean
  spots: () => { x: number; z: number; person: boolean; speed: number }[]
  dispose: () => void
}
let taken = 0

export function startTraffic(scene: Scene, hood: Neighborhood, paper: string, ink: string, outside: () => string, heard: (loud: boolean) => void, view: PerspectiveCamera): Traffic {
  const roll = Math.random
  const ahead = new Vector3()
  /** Whether a spot may be in the picture, also around the edges of it. Nobody turns up or goes home where that would be seen. */
  const seen = (x: number, z: number) => {
    view.getWorldDirection(ahead)
    const [dx, dz] = [x - view.position.x, z - view.position.z]
    // straight down one sees all around oneself
    if (Math.hypot(ahead.x, ahead.z) < 0.5) return true
    const half = Math.atan(Math.tan((view.fov * Math.PI) / 360) * Math.max(1, view.aspect)) + 0.2
    return Math.abs(Math.atan2(ahead.x * dz - ahead.z * dx, ahead.x * dx + ahead.z * dz)) < half
  }
  let drivers: Driver[] = []
  let walkers: Walker[] = []
  let close: { far: number; speed: number; blocked: number } | null = null
  let wait = 0
  const ends = (x: number, z: number, yaw: number, player: boolean, patient = false, long = 15): Thing[] => [3.5 - long / 2, long / 2 - 3.5].map((k) => ({ x: x - Math.sin(yaw) * k, z: z - Math.cos(yaw) * k, r: 3.3, player, patient }))
  const out = (d: { g: Goer }, me: Player) => Math.hypot(d.g.x - me.x, d.g.z - me.z)
  /** Where cars have to stop around a spot. It hardly ever changes, and there are hundreds. */
  let halts: Halt[] = []
  let haltsFor = { x: NaN, z: NaN, of: [] as unknown[] }
  function stops(charts: ReturnType<Neighborhood['charts']>, me: Player) {
    const { x, z, of } = haltsFor
    if (Math.abs(me.x - x) < 100 && Math.abs(me.z - z) < 100 && of.length === charts.length * 3 && charts.every((c, i) => of[i * 3] === c.crossings && of[i * 3 + 1] === c.at[0] && of[i * 3 + 2] === c.at[1])) return halts
    haltsFor = { x: me.x, z: me.z, of: charts.flatMap((c) => [c.crossings, c.at[0], c.at[1]]) }
    const near = (at: Point, c: { at: Point }) => Math.abs(at[0] + c.at[0] - me.x) < GONE + 300 && Math.abs(at[1] + c.at[1] - me.z) < GONE + 300
    return (halts = charts.flatMap((c) => c.crossings.flatMap((o, i) => (near(o.at, c) ? o.arms.map((a, k): Halt => ({ ...a, id: `${c.name} ${Math.round(o.at[0])} ${i} ${k}`, at: [a.at[0] + c.at[0], a.at[1] + c.at[1]], mid: [o.at[0] + c.at[0], o.at[1] + c.at[1]] })) : []))))
  }
  /** Who comes next, and whether all they are made of is cut. */
  let [next, ready] = [roll(), false]
  function join(g: Goer) {
    const person = buildPerson(paper, next)
    ;[next, ready] = [roll(), false]
    scene.add(person.root)
    walkers.push({ g, person, left: 2, age: 0, yaw: g.yaw, high: 0, back: 0, owed: 0, still: 99 })
  }
  const eyes = new Vector3()
  function say(w: Walker, loud: boolean) {
    hush(w)
    const text = aLine(loud ? 'yell' : 'talk', outside())
    w.says = balloon(text, loud, paper, ink)
    w.loud = loud
    w.left = loud ? 1.6 : 2.4 + text.length * 0.045
    w.age = 0
    if (loud) w.person.feel('surprised', 1.8)
    scene.add(w.says.o)
    heard(loud)
  }
  function hush(w: Walker) {
    w.says?.dispose()
    w.says = undefined
    w.person.talk(false)
  }
  function leave(w: Walker) {
    hush(w)
    w.person.root.removeFromParent()
    w.person.dispose()
  }
  /** One newcomer at a time, so that nothing ever stutters. */
  function fill(me: Player, first: boolean) {
    const person = walkers.length < WALKERS && (drivers.length >= DRIVERS || roll() < 0.5)
    if (!person && drivers.length >= DRIVERS) return
    if (person && !first && !ready) return
    const pieces = hood.charts().map((c) => c.roads)
    const from = somewhere(pieces, [me.x, me.z], first ? 120 : person ? 300 : NEAR, person ? 900 : FAR, person, roll)
    const g = from && setOff(pieces, from, person, roll)
    if (!g || (!first && Math.hypot(g.x - me.x, g.z - me.z) < (person ? DOT : 900) && seen(g.x, g.z))) return
    if (person) return void (air(g.x, 3, g.z) && join(g))
    if (drivers.some((d) => Math.hypot(d.g.x - g.x, d.g.z - g.z) < 40)) return
    const car = parked('traffic', g.x, 0, g.z, 0, CARS[Math.floor(roll() * CARS.length)])
    g.speed = 20
    g.front = car.d / 2 + 0.4
    drivers.push({ g, car, rig: hood.rig(car) })
  }
  let first = 60 // tries; the streets are already busy when one gets there
  let since = 0
  return {
    tick(me, seconds) {
      if (!ready && !(first > 0)) ready = cutFor(performance.now() + 0.7, paper, next)
      wait -= seconds
      since += seconds
      if (first > 0 || wait < 0) {
        // not before most of the streets are there, or everyone would start on the same one
        if (hood.charts().length > 5 || since > 6) for (let i = first > 0 ? 3 : 1; i; i--) fill(me, first-- > 0)
        wait = 0.4
      }
      const charts = hood.charts()
      const pieces = charts.map((c) => c.roads)
      const mine = me.car ? ends(me.car.x, me.car.z, me.car.yaw, true, false, me.car.d) : [{ x: me.x, z: me.z, r: 1.4, player: true }]
      const speed = me.car ? Math.hypot(me.car.vx, me.car.vz) : 0
      const people = walkers.map(({ g }) => ({ x: g.x, z: g.z, r: 1 }))
      const each = drivers.map((d) => ends(d.g.x, d.g.z, d.g.yaw, false, !!d.g.queued && d.g.queued < 60, d.car.d))
      const all = stops(charts, me)
      const clock = lightTime()
      close = null
      drivers = drivers.filter((d, i) => {
        const far = out(d, me)
        if (far > LOST || (far > GONE && !seen(d.g.x, d.g.z))) {
          d.rig.root.removeFromParent()
          return false
        }
        const others: Thing[] = []
        const add = (t: Thing) => { if (Math.abs(t.x - d.g.x) < ROUND && Math.abs(t.z - d.g.z) < ROUND) others.push(t) }
        mine.forEach(add)
        for (const { car } of hood.cars.values()) if (car !== me.car && Math.abs(car.x - d.g.x) < ROUND + car.d && Math.abs(car.z - d.g.z) < ROUND + car.d) ends(car.x, car.z, car.yaw, false, false, car.d).forEach(add)
        people.forEach(add)
        each.forEach((e, k) => { if (k !== i) e.forEach(add) })
        go(d.g, pieces, others, seconds, roll, all.filter((h) => Math.abs(h.at[0] - d.g.x) < 160 && Math.abs(h.at[1] - d.g.z) < 160), clock)
        const { x, z, yaw, speed: v, steer } = d.g
        Object.assign(d.car, { x, z, y: d.g.way.over ? deckOver(x, z) : 0, yaw, steer: Math.max(-0.6, Math.min(0.6, steer)), vx: -Math.sin(yaw) * v, vz: -Math.cos(yaw) * v })
        d.rig.pose(d.car, seconds, v)
        if (!close || far < close.far) close = { far, speed: v, blocked: far < 40 ? d.g.waited : 0 }
        return true
      })
      walkers = walkers.filter((w) => {
        const { g, person } = w
        const far = out(w, me)
        w.left -= seconds
        w.age += seconds
        if (w.says && (w.left < 0 || far > 60)) {
          hush(w)
          w.left = 30 + roll() * 30
        }
        // someone who comes up to it on foot gets a word, but only from one at a time
        if (!w.says && w.left < 0 && !me.car && far < 9 && Math.abs(me.y) < 3 && !walkers.some((o) => o.says)) say(w, false)
        const stands = !!w.says && !w.loud
        if (far > DOT || (far > 900 && !seen(g.x, g.z))) {
          leave(w)
          return false
        }
        // some footpaths of the map go on through a building, which is shut here
        w.back -= seconds
        if (g.way.kind === 'walk' && !g.way.over && w.back < 0) {
          const [ex, ez] = [g.way.to[0] - g.x, g.way.to[1] - g.z]
          const k = Math.min(1, 3 / (Math.hypot(ex, ez) || 1))
          if (!air(g.x + ex * k, w.high + 3, g.z + ez * k) && air(g.x, w.high + 3, g.z)) { turnBack(g, pieces, roll); w.back = 1.5 }
        }
        if (!stands) go(g, pieces, [], seconds, roll)
        let [dx, dz] = [g.x - me.x, g.z - me.z]
        let quick = stands ? 0 : g.speed
        if (me.car && speed > 5 && far < 12 + speed * 0.7 && dx * me.car.vx + dz * me.car.vz > 0) {
          // out of the way, to the side it is already on
          const [ux, uz] = [-me.car.vz / speed, me.car.vx / speed]
          const side = Math.sign(dx * ux + dz * uz) || 1
          if (Math.abs(dx * ux + dz * uz) < 7) {
            g.x += ux * side * 15 * seconds
            g.z += uz * side * 15 * seconds
            quick = 15
            if (!w.loud || !w.says) say(w, true)
          }
        }
        ;[dx, dz] = [g.x - me.x, g.z - me.z]
        const gap = Math.hypot(dx, dz)
        if (!me.car && gap < 1.7 && gap > 0.01 && Math.abs(me.y) < 3) {
          g.x += (dx / gap) * (1.7 - gap)
          g.z += (dz / gap) * (1.7 - gap)
        }
        const high = (w.high = g.way.over ? deckOver(g.x, g.z) : footing(g.x, g.z, w.high))
        person.root.position.set(g.x, high, g.z)
        const turn = (stands ? Math.atan2(dx, dz) : g.yaw) - w.yaw
        w.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-8 * seconds))
        person.root.rotation.y = w.yaw
        w.owed += seconds
        // what its arms and legs do is most of the work, so far away it is done less often, and hardly at all where nobody looks
        const every = far < SHADOW ? 1 : !seen(g.x, g.z) ? 30 : Math.min(8, 1 << Math.floor(Math.max(0, Math.log2(far / LIVELY) + 1)))
        if (++w.still >= every) {
          person.look(!me.car && far < 14 ? eyes.set(me.x, me.y + 5.2, me.z) : null)
          person.stride(Math.min(w.owed, 0.1), quick, true)
          person.talk(!!w.says)
          w.owed = w.still = 0
        }
        if (w.says) {
          w.says.o.position.set(g.x, high + 6.9, g.z)
          w.says.grow(Math.min(w.age / 0.16, w.left / 0.12))
        }
        return true
      })
      movingWalk(drivers.filter((d) => out(d, me) < 80).map((d) => block(d.car)))
    },
    shift([x, z]) {
      for (const { g } of [...drivers, ...walkers]) {
        g.x -= x
        g.z -= z
        g.from = [g.from[0] - x, g.from[1] - z]
        // the next stretch may be the same one as this one, so each is a new thing
        g.way = { ...g.way, to: [g.way.to[0] - x, g.way.to[1] - z] }
        if (g.next) g.next = { ...g.next, to: [g.next.to[0] - x, g.next.to[1] - z] }
      }
    },
    nearest: () => close,
    within: (x, z, within) => drivers.some((d) => Math.hypot(d.g.x - x, d.g.z - z) < within && Math.abs(pace(d.car)) < 12),
    take(x, z, within) {
      const d = drivers.filter((o) => Math.abs(pace(o.car)) < 12).sort((a, b) => Math.hypot(a.g.x - x, a.g.z - z) - Math.hypot(b.g.x - x, b.g.z - z))[0]
      if (!d || Math.hypot(d.g.x - x, d.g.z - z) > within) return null
      drivers = drivers.filter((o) => o !== d)
      d.rig.root.removeFromParent()
      join({ ...d.g, person: true, side: 1, haste: 2, speed: 0 })
      return { ...d.car, key: `taken ${++taken}`, vx: 0, vz: 0, steer: 0 }
    },
    spots: () => [...drivers.map((d) => ({ x: d.g.x, z: d.g.z, person: false, speed: d.g.speed })), ...walkers.map((w) => ({ x: w.g.x, z: w.g.z, person: true, speed: w.g.speed }))],
    dispose() {
      for (const d of drivers) d.rig.root.removeFromParent()
      walkers.forEach(leave)
      movingWalk([])
    },
  }
}
