/**
 * A race through streets: gates with a checkered banner, three rivals who know the way, a countdown and a prize. It was a job in the core world until
 * December 2026, and waits for a universe of its own (docs/worlds.md, "Under construction"). So nothing loads it yet. What is counted there needs its own work in rules/story/money.ts.
 */
import * as T from 'three'
import { type Car, parked } from '@/rules/play/drive'
import { clock } from '@/rules/story/errands'
import type { Point } from '@/rules/home/plan'
import { along, chase, course, gates, type Rival } from '@/rules/play/race'
import { rideOf } from '@/rules/things/vehicles'
import type { Neighborhood, Rig } from '@/scene/earth/neighborhood'
import type { Sound } from '@/engine/sound/sound'

export type Racer = { x: number; z: number; car: Car | null }
export const PRIZES = [200, 90, 40, 10]
export const PLACES = ['1st', '2nd', '3rd', '4th']
/** What it says while it runs: big is what fills the screen before the start. */
export type Says = { big?: string | null; title?: string; say?: string; /** At the finish: from 0. */ placed?: number }

/** Null where there are not enough streets. The car of whoever races is put on the last spot of the grid, which is the most fun. */
export function startRace(root: T.Object3D, hood: Pick<Neighborhood, 'charts' | 'thing' | 'rig'>, me: Racer, sound: Pick<Sound, 'beep' | 'chime'>, tell: (what: Says) => void) {
  const track = me.car && course(hood.charts().map((c) => c.roads), [me.x, me.z], Math.random)
  if (!track || !me.car) return null
  const all = gates(track, 420)
  const { way: [dx, dz] } = along(track, 0)
  const spot = (back: number, off: number): Point => [track.line[0][0] - dx * back - dz * off, track.line[0][1] - dz * back + dx * off]
  const yaw = Math.atan2(-dx, -dz)
  const [x, z] = spot(20, 5.5)
  Object.assign(me.car, { x, z, y: 0, yaw, vx: 0, vz: 0, vy: 0, pitch: 0, air: 0, steer: 0 })
  const best = Math.min(125, rideOf(me.car.kind).top * 0.5)
  const rivals = [0.99, 0.93, 0.86].map((k, i): Rival & { car: Car; rig: Rig; done: number } => {
    const kind = i === 0 ? 'sport' : 'car'
    const [far, off] = [i < 2 ? 0 : -20, i === 1 ? 5.5 : -5.5]
    const [u, v] = spot(-far, off)
    const car: Car = { ...parked(`rival ${i}`, u, 0, v, 0, rideOf(kind).size), kind, yaw }
    return { far, speed: 0, top: Math.max(44, best * k), off, car, rig: hood.rig(car), done: 0 }
  })
  const marks = all.map((d) => {
    const { at, way } = along(track, d)
    const o = hood.thing('gate', (s, tone) => {
      for (const k of [-1, 1]) {
        s.prism([[k * 19 - 0.5, -0.5], [k * 19 + 0.5, -0.5], [k * 19 + 0.5, 0.5], [k * 19 - 0.5, 0.5]], 0, 17, tone(0.25))
        s.prism([[k * 19 - 1.4, -1.4], [k * 19 + 1.4, -1.4], [k * 19 + 1.4, 1.4], [k * 19 - 1.4, 1.4]], 0, 0.8, tone(0.4))
      }
      // a checkered banner
      for (let i = 0; i < 19; i++) for (const j of [0, 1]) s.prism([[i * 2 - 19, -0.15], [i * 2 - 17, -0.15], [i * 2 - 17, 0.15], [i * 2 - 19, 0.15]], 13.4 + j * 1.8, 15.2 + j * 1.8, tone((i + j) % 2 ? 0.85 : 0.02))
    })
    o.position.set(at[0], 0, at[1])
    o.rotation.y = Math.atan2(-way[0], -way[1])
    root.add(o)
    return o
  })
  let [next, wait, time, over] = [0, 4, 0, false]
  /** How far along someone is, who may be off the line. */
  function progress(who: Racer) {
    if (next >= all.length) return track!.long
    const [u, v] = along(track!, all[next]).at
    return Math.max(next ? all[next - 1] : 0, all[next] - Math.hypot(u - who.x, v - who.z))
  }
  return {
    /** Whether everyone waits for the start, with the brakes on. */
    waiting: () => wait > 0,
    /** For the map, and so that nobody drives through them. */
    rivals: () => rivals.map((r) => r.car),
    target: (): Point | null => (over ? null : along(track, all[next]).at),
    /** What is left of the way, from where someone is on it. */
    line: (who: Racer): Point[] => { const from = progress(who); return [along(track, from).at, ...track.line.filter((_, i) => track.marks[i] > from)] },
    tick(who: Racer, seconds: number) {
      if (wait > 0) {
        const was = Math.ceil(wait)
        wait -= seconds
        const now = Math.ceil(wait)
        if (now !== was) sound.beep(now <= 0), tell({ big: now > 3 ? null : now > 0 ? `${now}` : 'Go!' })
        for (const r of rivals) r.rig.pose(r.car, seconds, 0)
        return
      }
      time += seconds
      const mine = progress(who)
      for (const r of rivals) {
        // they wait a little for someone far behind, and hurry after someone far ahead
        const usual = r.top
        r.top = usual * (1 + Math.max(-0.2, Math.min(0.12, (mine - r.far) / 1600)))
        if (r.far < track.long) chase(track, r, seconds)
        r.top = usual
        if (r.far >= track.long && !r.done) r.done = time
        const { at, way } = along(track, r.far)
        const { way: on } = along(track, r.far + 14)
        const k = 1 - Math.exp(-7 * seconds)
        const before = r.car.yaw
        const to = Math.atan2(-on[0], -on[1])
        r.car.yaw += Math.atan2(Math.sin(to - r.car.yaw), Math.cos(to - r.car.yaw)) * k * 0.7
        r.car.steer = Math.max(-0.6, Math.min(0.6, (before - r.car.yaw) * 14))
        r.car.x += (at[0] - way[1] * r.off - r.car.x) * k
        r.car.z += (at[1] + way[0] * r.off - r.car.z) * k
        Object.assign(r.car, { vx: -Math.sin(r.car.yaw) * r.speed, vz: -Math.cos(r.car.yaw) * r.speed })
        r.rig.pose(r.car, seconds, r.done ? 0 : r.speed)
      }
      if (over) return
      const to = along(track, all[next]).at
      if (Math.hypot(to[0] - who.x, to[1] - who.z) < 27) {
        over = ++next === all.length
        sound.chime(over)
        if (over) return tell({ placed: rivals.filter((r) => r.done).length, say: clock(time) })
      }
      tell({ title: `${PLACES[rivals.filter((r) => r.done || r.far > mine).length]} of ${rivals.length + 1}`, say: `Gate ${next + 1} of ${all.length}, ${clock(time)}` })
    },
    shift([u, v]: Point) {
      track.line = track.line.map(([a, b]): Point => [a - u, b - v])
      for (const o of marks) (o.position.x -= u), (o.position.z -= v)
      for (const { car } of rivals) (car.x -= u), (car.z -= v)
    },
    /** Whoever is still driving goes home. */
    dispose() {
      for (const o of marks) o.removeFromParent()
      for (const r of rivals) r.rig.root.removeFromParent()
    },
  }
}
