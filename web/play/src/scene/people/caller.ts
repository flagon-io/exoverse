/** Somebody at one's own front door, on one morning and never again: see `neighbors` in rules/story/sameroom.ts. They knock, wait, say what they have practiced, and walk home. */
import * as T from 'three'
import { past } from '@/rules/story/story'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { walkable } from '@/rules/earth/roads'
import { support } from '@/rules/play/walk'
import { type Eyes, lookedAt } from '@/scene/homes/around'
import { hourHere } from '@/scene/light/daylight'
import { note } from '@/state/game'
import type { stepOf } from '@/game/work/doorstep'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import type { startSound } from '@/engine/sound/sound'
import { did, speak, story } from '@/state/story'
import { NELLA, walking } from '@/scene/kit/coats'
import { posed, type Troupe, troupe } from '@/scene/kit/kit'

type Step = ReturnType<typeof stepOf>
/** From when to when one may knock at somebody's door. */
const MORNING = [7, 12]
/** How far from somebody they keep when walking past, in feet. */
const ROOM = 3

/** Whether a spot is somewhere in front of somebody's eyes, with a good margin. Walls don't count: better once too often. */
const watched = (eyes: Eyes, x: number, z: number) => { const d = Math.hypot(x - eyes.x, z - eyes.z) || 1; return (-Math.sin(eyes.yaw) * (x - eyes.x) - Math.cos(eyes.yaw) * (z - eyes.z)) / d > 0.4 }

/** From the front door straight to the street, and then along it, on the near side. Just straight on where there is no street. */
export function wayOff(hood: Pick<Neighborhood, 'charts'>, at: Step): Point[] {
  const from = turned(at.x, at.z, at.turn, [-2.3 * at.side, 0])
  const out = (d: number) => turned(at.x, at.z, at.turn, [-2.3 * at.side, d])
  const roads = hood.charts().flatMap((c) => c.ways.filter((r) => walkable(r.kind) && !r.over).map((r) => ({ keep: r.kind === 'walk' ? 0 : r.width / 2 + 3.5, line: r.line.map(([x, z]): Point => [x + c.at[0], z + c.at[1]]) })))
  for (let d = 4; d < 130; d++) {
    const p = out(d)
    for (const { keep, line } of roads) for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
      const l = Math.hypot(dx, dz) || 1
      const u = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (l * l)
      if (u < 0 || u > 1) continue
      const off = ((p[0] - a[0]) * -dz + (p[1] - a[1]) * dx) / l
      if (Math.abs(off) > keep + 1) continue
      // the way on which there is more of the street
      const on = line.length - i >= i || (line.length === 2 && u < 0.5)
      const rest = on ? line.slice(i) : line.slice(0, i).reverse()
      const side = Math.sign(off || 1) * keep
      const n = (q: Point, r: Point): Point => { const m = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; const s = on ? side : -side; return [(-(r[1] - q[1]) / m) * s, ((r[0] - q[0]) / m) * s] }
      return [from, p, ...rest.map((q, k): Point => { const v = n(k ? rest[k - 1] : on ? a : b, q); return [q[0] + v[0], q[1] + v[1]] })]
    }
  }
  return [from, out(150)]
}

export function startCaller(root: T.Object3D, sound: ReturnType<typeof startSound>, hood: Neighborhood) {
  let who: { o: T.Group; one: Troupe; n: number; at: Step; x: number; z: number; /** Where they walk, once they do, from the door on. */ way: Point[]; /** How far they have gone. */ gone: number; y: number; yaw: number; knock: number; said: boolean; /** Seconds before they turn around. */ stay: number } | null = null
  let [wait, aim] = [20, false]
  const leave = () => { who?.o.traverse((c) => { if (c instanceof T.Mesh || c instanceof T.LineSegments) { c.geometry.dispose(); (c.material as T.Material).dispose() } }); who?.o.removeFromParent(); who = null }
  return {
    key(code: string): boolean {
      if (code !== 'KeyE' || !aim || !who || who.said) return false
      who.said = true
      sound.mumble(false)
      did('neighbors:morning')
      speak('Somebody with gloves and a list', ['Good day. We are from next door.', 'I practiced that.'], () => note('There is one name on the list. It gets a tick', 'door'))
      return true
    },
    hint: () => (aim && who && !who.said ? { say: 'Somebody with gloves and a list', hint: 'E to say good morning' } : null),
    /** step: where one stands in front of the door, for as long as that is known. */
    tick(eyes: Eyes, seconds: number, step: () => Step) {
      aim = false
      if (!who) {
        if ((wait -= seconds) > 0) return
        wait = 3
        const now = hourHere()
        if (now < MORNING[0] || now >= MORNING[1] || !past(story(), 'lamp') || past(story(), 'neighbors')) return
        const at = step()
        const far = Math.hypot(at.x - eyes.x, at.z - eyes.z)
        // nobody comes out of nowhere: not next to somebody, and not in front of their eyes
        if (far > 70 || far < 12) return
        if (watched(eyes, at.x, at.z)) return void (wait = 0.7)
        const o = new T.Group()
        const one = troupe(o, 1)
        const n = one.add(posed(walking(NELLA, -1), walking(NELLA, 1)))
        one.build()
        root.add(o)
        const way = wayOff(hood, at)
        who = { o, one, n, at, x: way[0][0], z: way[0][1], way: way.slice(1), gone: 0, y: at.y, yaw: (-at.turn * Math.PI) / 180, knock: 0, said: false, stay: 9 }
      }
      const w = who
      const going = w.said && (w.stay -= seconds) < 0
      let to = (-w.at.turn * Math.PI) / 180
      if (going && w.way.length) {
        const [dx, dz] = [w.way[0][0] - w.x, w.way[0][1] - w.z]
        const [left, go] = [Math.hypot(dx, dz), 3.6 * seconds]
        to = Math.atan2(-dx, -dz)
        // somebody who stands in the way gets walked around, on the side where there is more room
        const [ex, ez] = [eyes.x - w.x, eyes.z - w.z]
        const [ahead, off] = [(ex * dx + ez * dz) / left, (ez * dx - ex * dz) / left]
        const round = ahead > -0.5 && ahead < 7 && Math.abs(off) < ROOM ? (off > 0 ? 0.62 : -0.62) : 0
        if (left <= go || (round && left < ROOM)) { if (left <= go) [w.x, w.z] = w.way[0]; w.way.shift() } else {
          const [c, s] = [Math.cos(round), Math.sin(round)]
          const [ux, uz] = [(dx * c + dz * s) / left, (dz * c - dx * s) / left]
          w.x += ux * go; w.z += uz * go
          to = Math.atan2(-ux, -uz)
        }
        w.gone += go
        w.y += (Math.max(0, support(w.x, w.z, w.y)) - w.y) * Math.min(1, seconds * 9)
      }
      const { x, z } = w
      const far = Math.hypot(x - eyes.x, z - eyes.z)
      if (!going && far < 14) to = Math.atan2(-(eyes.x - x), -(eyes.z - z))
      if (!w.said && (w.knock -= seconds) < 0 && far > 9) { w.knock = 14; for (const t of [0, 350, 700]) setTimeout(() => sound.thump(6), t); note('Somebody knocks at your front door', 'door') }
      w.yaw += Math.atan2(Math.sin(to - w.yaw), Math.cos(to - w.yaw)) * Math.min(1, seconds * 4)
      w.one.set(w.n, x, w.y, z, w.yaw, 1, 0.5 + 0.5 * Math.sin((w.gone * Math.PI) / 1.25))
      w.one.moved()
      if (far > 260 || (going && !w.way.length && !watched(eyes, x, z)) || (w.gone > 90 && far > 60 && !watched(eyes, x, z))) return leave()
      aim = !w.said && !!lookedAt(eyes, [{ x, y: w.y, z, mid: 3.4 }], 12, undefined, 0.8)
    },
    shift([x, z]: readonly [number, number]) { if (who) Object.assign(who, { x: who.x - x, z: who.z - z, at: { ...who.at, x: who.at.x - x, z: who.at.z - z }, way: who.way.map(([a, b]): Point => [a - x, b - z]) }) },
    dispose: leave,
  }
}
