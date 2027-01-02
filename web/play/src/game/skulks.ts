/**
 * Skulks, in the streets of the earth. Everybody says that they are extinct. A few times a day there is a plant pot, a bin or a stack of tires where
 * there wasn't one yesterday, and two ears that go down as soon as one looks. Nothing points at them: no mark, no hint, no quest. How they
 * behave is in rules/people/skulks.ts.
 */
import type * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { hidden, SPIED, type Skulk, skulking, spiedToday } from '@/rules/people/skulks'
import { support } from '@/rules/play/walk'
import { FOUND_AT } from '@/rules/season/calendar'
import { dayOf } from '@/rules/story/money'
import type { Sound } from '@/engine/sound/sound'
import { buildSkulk, type Peeking } from '@/scene/people/skulk'
import { lift } from '@/scene/earth/land'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { note } from '@/state/game'
import { clock, deed, story } from '@/state/story'
import { kerbs } from './kerbs'

const SAYS = [
  'You looked at each other. One of you was not supposed to be there', 'It was never here. Neither were you', 'They are extinct. That one was in a hurry about it', 'It blinked first. Officially, that counts',
  'Nobody will believe you. That is how it works', 'It has seen you before. You hadn’t seen it', 'There was a sandwich missing yesterday. Never mind',
]
/** From how far on they are there, and draw, in feet. */
const [NEAR, SHOWN] = [700, 420]
type Hidden = { id: string; at: Point; n: number; k: Skulk; it: Peeking }
type Eyes = { x: number; y: number; z: number; yaw: number; pitch: number; /** On foot, and under the open sky. */ out: boolean }

export function startSkulks(scene: T.Object3D, hood: Neighborhood, sound: Sound) {
  let all: Hidden[] = []
  /** Those that have yet to be drawn. Each takes as long as half a picture has, so they come one at a time. */
  let due: Pick<Hidden, 'id' | 'at' | 'n'>[] = []
  let [time, looked, day] = [0, 0, 0]
  const drop = (o: Hidden) => o.it.dispose()
  const stand = (o: Hidden) => o.it.root.position.set(o.at[0], lift(...o.at) + Math.max(0, support(o.at[0], o.at[1], 2)), o.at[1])
  function spread(x: number, z: number) {
    const [today, now] = [dayOf(clock()), spiedToday(story(), clock())]
    if (day !== today) { all.forEach(drop); all = []; day = today }
    const want = kerbs(hood, x, z, today, { each: 3, near: NEAR, off: 8.5, salt: 5_417_939 }, (id) => !FOUND_AT.test(id) || now.includes(id))
    // what it stood behind stays until one has left: only the Skulk is gone
    all = all.filter((o) => (o.k.seen ? Math.hypot(o.at[0] - x, o.at[1] - z) < NEAR : want.has(o.id) && now.length < SPIED) || (drop(o), false))
    due = now.length < SPIED ? [...want].filter(([id]) => !all.some((o) => o.id === id)).map(([id, { at, n }]) => ({ id, at, n })) : []
    all.forEach(stand)
  }
  function come() {
    const next = due.shift()
    if (!next) return
    const o = { ...next, k: hidden(), it: buildSkulk(next.n) }
    scene.add(o.it.root)
    all.push(o)
    stand(o)
  }
  return {
    /** For looking at it. */
    all: () => all.map((o) => ({ id: o.id, at: o.at, ...o.k })),
    tick(eyes: Eyes, seconds: number, streets: boolean) {
      time += seconds
      if (time > looked) { looked = time + 2; if (streets && story().begun) spread(eyes.x, eyes.z) } else come()
      // one walks as if all of it were flat, and is lifted onto the hills afterwards
      const ground = all.length ? lift(eyes.x, eyes.z) : 0
      for (const o of all) {
        const [dx, dz] = [o.at[0] - eyes.x, o.at[1] - eyes.z]
        const far = Math.hypot(dx, dz)
        o.it.root.visible = far < SHOWN
        if (far >= SHOWN) continue
        // how far off the middle of the picture it is
        const flat = Math.cos(eyes.pitch)
        const [vx, vy, vz] = [dx, o.it.root.position.y + 2.5 - eyes.y - ground, dz]
        const off = Math.acos(Math.min(1, Math.max(-1, (-Math.sin(eyes.yaw) * flat * vx + Math.sin(eyes.pitch) * vy - Math.cos(eyes.yaw) * flat * vz) / Math.hypot(vx, vy, vz))))
        if (skulking(o.k, eyes.out ? far : Infinity, off, Math.min(0.1, seconds)) && deed({ do: 'spy', spot: o.id })) { sound.toy('sorry'); note(SAYS[(story().tally.skulks ?? 1) % SAYS.length], 'eye'); setTimeout(() => sound.toy('page'), 1250) }
        o.it.tick(seconds, o.k.gone ? -1 : o.k.up, Math.atan2(-dx, -dz), o.k.seen && !o.k.gone)
      }
    },
    shift([x, z]: readonly [number, number]) { for (const o of all) o.at = [o.at[0] - x, o.at[1] - z], o.it.root.position.x -= x, o.it.root.position.z -= z; due = []; looked = 0 },
    dispose() { all.forEach(drop); all = []; due = [] },
  }
}
