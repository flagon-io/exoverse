/**
 * How each of the seven stores on the Late Mile hands something over: a few seconds behind the counter, as the trade has it. What was bought
 * is one's own before any of this begins, so nothing is lost by walking off. What it is played with sits in the crowd of the world (troupe in
 * kit.ts), and costs no picture of its own.
 *
 * Feet of a store: u along its counter, y up, v towards the street. The top of the counter is TOP high, and its middle is at v = BACK.
 */
import * as T from 'three'
import type { Bought, StoreId } from '@/rules/things/boutiques'
import { me } from '@/state/me'
import type { Sound } from '@/engine/sound/sound'
import { bar } from '@/scene/space/surface'
import type { Stage } from '@/game/places/towns'
import { IDLE, showpiece } from '@/scene/things/wares'
import { can, hoop, orb } from '@/scene/kit/exoparts'
import { glow } from '@/scene/kit/hours'
import { box, type Draw, paint as plain, poly, posed, type Troupe } from '@/scene/kit/kit'

const [TOP, BACK, CEILING] = [4.15, -13.8, 13.9]
/** How high the shelf hangs that is the wrong way up, for whoever falls that way. */
const SHELF = TOP + 5
/** How high what is sold stands, in feet: as in the window. */
const HIGH = 2.5
/** How long it takes from the counter into one's bag. */
const OVER = 0.75
type How = { yaw?: number; scale?: number; /** From the one picture of it to the other. */ to?: number; pitch?: number; roll?: number }
type Put = (n: number, u: number, y: number, v: number, how?: How) => void
/** Where the thing itself is. flat: how high it is of what it should be. */
type Ware = { u: number; y: number; v: number; yaw: number; roll: number; scale: number; flat: number }
type Act = { seconds: number; /** What it is played with, in the order of `set`. */ props: () => ReturnType<typeof posed>[]; /** What whoever keeps the store says to it. */ says: string; beats: [at: number, (sound: Sound) => void][]; /** When they hop. */ hops: number[]; at: (t: number, set: Put, ware: Ware) => void }

/** It is midnight on this street, and its light has next to no red in it: what is wood or brass by day needs more of that to begin with. */
const paint = (c: string) => { const o = plain(c); o.r *= 1.9; o.g *= 1.3; return o }
const clamp = (n: number) => Math.max(0, Math.min(1, n))
/** From 0 to 1 between two moments, softly. */
const ease = (t: number, a: number, b: number) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k) }
/** Down from 1 at that moment, for a blow and what it does. */
const after = (t: number, at: number, long: number) => (t < at ? 0 : clamp(1 - (t - at) / long))
/** Falls from here to there, whichever way that is. */
const drop = (from: number, to: number, since: number, much: number) => (from > to ? Math.max(to, from - (much / 2) * since * since) : Math.min(to, from + (much / 2) * since * since))
/** Lands, and thinks better of it twice. */
const bounce = (from: number, floor: number, since: number) => {
  const fall = Math.sqrt((from - floor) / 15)
  if (since < fall) return from - 15 * since * since
  since -= fall
  for (const [long, high] of [[0.44, 0.9], [0.24, 0.28]]) { if (since < long) return floor + high * 4 * (since / long) * (1 - since / long); since -= long }
  return floor
}
const [TIN, WOOD, SLAT, CREAM, RED, DARK, GOLD] = ['#8b90a4', '#a8744f', '#8a5a3a', '#fff3dc', '#e0523f', '#33284a', '#e8b85c'].map(paint)
const ACTS: Record<StoreId, Act> = {
  // down is a matter of which way the lever points
  physics: {
    seconds: 4.7, says: 'Wrong way. One moment. It is one of these three.', hops: [1.15, 3.1],
    props: () => [
      posed((q) => { box(q, -0.9, 0, -0.6, 1.8, 0.7, 1.2, TIN); box(q, -0.2, 0.7, -0.5, 0.4, 0.2, 1, DARK) }),
      posed((q) => { bar(q, [0, 0, 0], [0, 1.9, 0], 0.22, TIN); orb(q, 0, 2.1, 0, 0.36, RED) }),
      ...['#ffd84a', '#ff7ac0', '#7de8c8'].map((c) => posed((q) => box(q, -0.35, 0, -0.35, 0.7, 0.7, 0.7, paint(c)))),
      posed((q) => { can(q, 0, 0, 0, 0.34, 0.8, CREAM, 12); q.add(new T.TorusGeometry(0.24, 0.07, 6, 12).translate(0.42, 0.42, 0), CREAM, 60) }),
      posed((q) => { box(q, -8.4, 0, -1.1, 12.8, 0.3, 2.2, WOOD); for (const x of [-7.6, 3.6]) bar(q, [x, 0.3, 0], [x, 5, 0], 0.16, TIN); box(q, -8.4, -0.35, -1.2, 12.8, 0.4, 0.14, SLAT) }),
    ],
    beats: [[0.15, (s) => s.click()], [0.55, (s) => s.clang(6)], [1.25, (s) => s.thump(9)], [1.75, (s) => s.clang(6)], [2.35, (s) => s.thump(7)], [2.75, (s) => s.clang(6)], [3.5, (s) => s.thump(8)], [3.95, (s) => s.tock(0.7)]],
    at(t, set, ware) {
      const lever = 0.9 - 1.8 * ease(t, 0.5, 0.62) + 0.9 * ease(t, 1.7, 1.82) + 0.9 * ease(t, 2.7, 2.82)
      const down = CEILING * (1 - ease(t, 0, 0.35) + ease(t, 4.2, 4.6))
      set(6, 0, SHELF + down, BACK); set(0, 5, TOP, BACK); set(1, 5, TOP + 0.8, BACK, { roll: lever })
      // up, then to the side, and then the way it was sold
      const fly = (u: number, high: number, late: number) => {
        const [a, b, c] = [t - 0.62 - late, t - 1.82 - late, t - 2.82 - late]
        const under = SHELF - high
        if (a < 0) return { u, y: TOP, roll: 0 }
        if (b < 0) return { u, y: drop(TOP, under, a, 44), roll: Math.PI * ease(a, 0, 0.48) }
        if (c < 0) return { u: drop(u, u - 5.5, b, 34), y: under, roll: Math.PI * (1 - 0.5 * ease(b, 0, 0.5)) }
        return { u: u - 5.5 + 5.5 * ease(c, 0, 0.8), y: bounce(under, TOP, c), roll: (Math.PI / 2) * (1 - ease(c, 0, 0.5)) }
      }
      const small = (n: number, u: number, high: number, late: number, v: number) => { const f = fly(u, high, late); set(n, f.u, f.y + (high / 2) * (1 - Math.cos(f.roll)), BACK + v, { roll: f.roll }) }
      for (let i = 0; i < 3; i++) small(2 + i, 1.7 + i * 0.95, 0.7, 0.04 + i * 0.05, i % 2 ? -0.4 : 0.3)
      small(5, -2.6, 0.8, 0.1, 0.4)
      const f = fly(0, HIGH, 0)
      Object.assign(ware, { u: f.u, y: f.y + (HIGH / 2) * (1 - Math.cos(f.roll)), roll: f.roll, flat: ease(t, 0, 0.25) })
    },
  },
  // the you next door had it on, and takes it off
  otheryou: {
    seconds: 4.6, says: 'You are taking it off yourself. Say thank you. No, to you.', hops: [3.6],
    props: () => {
      const looks = me()?.looks
      const [skin, sleeve] = [paint(looks?.skin ?? '#f0c49a'), paint(looks?.topColor ?? '#d9482b')]
      const arm = (fingers: Draw): Draw => (q, fine) => { bar(q, [0, 0, -4.4], [0, 0, -1.7], 0.86, sleeve); bar(q, [0, 0, -1.8], [0, 0, -0.6], 0.56, skin); orb(q, 0, 0, -0.3, 0.52, skin, 12, 0.7); fingers(q, fine) }
      return [
        posed((q) => { hoop(q, 0, 4, 0, 3.1, '#e8c07a', 0.4, 0, 1, 26); for (const k of [-1, 1]) bar(q, [k * 1.4, 1.2, 0], [k * 2, 0, k * 0.5], 0.36, GOLD); q.add(new T.CircleGeometry(3, 26).translate(0, 4, -0.05), glow('#8fc4dc'), 90); for (const k of [-0.7, 0.5]) q.add(new T.PlaneGeometry(0.26, 3).rotateZ(-0.6).translate(k, 4.6, 0.02), glow('#e8f8ff'), 90) }),
        posed((q) => hoop(q, 0, 0, 0, 1, '#ffffff', 0.1, 0, 1, 20)),
        // four fingers and a thumb around it, and then flat
        posed(arm((q) => { for (let i = 0; i < 4; i++) bar(q, [-0.42 + i * 0.28, -0.05, -0.1], [-0.42 + i * 0.28, 0.42, 0.55], 0.2, skin); bar(q, [0.45, 0, -0.3], [0.62, 0.62, 0.1], 0.22, skin) }), arm((q) => { for (let i = 0; i < 4; i++) bar(q, [-0.42 + i * 0.28, -0.05, -0.1], [-0.48 + i * 0.32, -0.08, 0.78], 0.2, skin); bar(q, [0.45, 0, -0.3], [0.96, 0.05, 0.05], 0.22, skin) })),
        posed(arm((q) => { for (let i = 0; i < 4; i++) bar(q, [0.1, 0.36 - i * 0.24, 0.1], [-0.5, 0.36 - i * 0.24, 0.06], 0.23, skin); bar(q, [0, 0.3, -0.2], [0.04, 1.05, -0.12], 0.25, skin) })),
      ]
    },
    beats: [[0.1, (s) => s.gun('up')], [0.95, (s) => s.toy('open')], [2.3, (s) => s.thump(4)], [3.1, (s) => s.toy('open')], [3.45, (s) => s.chime(false)]],
    at(t, set, ware) {
      const [up, gone] = [ease(t, 0, 0.7), ease(t, 4.1, 4.6)]
      const v = BACK - 0.9
      set(0, 0, TOP - 5.6 * (1 - up) - 5.6 * gone, v, { yaw: Math.sin(t * 2) * 0.03, scale: 0.74 })
      const [out, thumb] = [ease(t, 0.9, 1.9) - ease(t, 2.5, 2.95), ease(t, 3.05, 3.4) - ease(t, 3.85, 4.1)]
      const ripple = Math.max(after(t, 0.9, 0.9), after(t, 2.8, 0.25), after(t, 3.05, 0.7))
      set(1, 0, TOP + 2.96, v + 0.12, { scale: ripple ? 0.5 + (1 - ripple) * 1.6 : 0 })
      // it comes in far enough to put it down
      const low = ease(t, 1.7, 2.25)
      const hand = { v: v - 1 + out * 3, y: TOP + 2.5 - low * 1.85 + ease(t, 2.4, 2.8) * 1.9 }
      set(2, 0, hand.y, hand.v, { scale: out > 0.01 ? 1 : 0, to: ease(t, 2.2, 2.4) })
      set(3, 0, TOP + 2.7 + Math.sin(t * 9) * 0.08 * thumb, v - 0.8 + thumb * 2.4, { scale: thumb > 0.01 ? 1 : 0 })
      const held = t < 2.3
      Object.assign(ware, { y: held ? Math.max(TOP, hand.y + 0.25 - low * 0.3) : TOP, v: held ? hand.v + 0.5 : v + 2.5, scale: ease(t, 0.95, 1.4) })
    },
  },
  // it has been looked at by a mechanic, which is what voids it
  warranty: {
    seconds: 4.9, says: 'It did that before. You saw it do that before.', hops: [1.1, 1.8, 2.5],
    props: () => [
      posed((q) => { can(q, 0, 0, 0, 1, 0.5, TIN, 14); can(q, 0, 0.5, 0, 0.4, 1.7, DARK, 10); orb(q, 0, 2.3, 0, 0.55, RED) }),
      posed((q) => { bar(q, [0, 0, 0], [-4.2, 0, 0], 0.34, TIN); bar(q, [-3.9, 1, 0], [-3.9, -1, 0], 1.1, RED); for (const y of [1, -1.2]) can(q, -3.9, y, 0, 0.7, 0.2, TIN, 12) }),
      posed((q) => poly(q, Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const r = i % 2 ? 0.5 : 1.25; return [Math.cos(a) * r, Math.sin(a) * r, 0] }), glow('#ffd84a'))),
      ...[0, 1, 2].map(() => posed((q) => { can(q, 0, 0, 0, 0.3, 0.18, TIN, 6); can(q, 0, -0.5, 0, 0.14, 0.5, TIN, 8) })),
      posed((q) => { can(q, 0, 0.35, 0, 0.2, 9, TIN, 8); can(q, 0, 0, 0, 0.95, 0.4, DARK, 16) }),
      posed((q) => { q.add(new T.CylinderGeometry(0.85, 0.85, 0.1, 18).rotateX(Math.PI / 2), glow('#ff3f3f'), 40); for (const k of [-1, 1]) q.add(new T.BoxGeometry(1.15, 0.2, 0.06).rotateZ((k * Math.PI) / 4).translate(0, 0, 0.07), glow('#ffffff'), 40) }),
    ],
    beats: [[0.1, (s) => s.click()], [1, (s) => s.clang(16)], [1.7, (s) => s.clang(18)], [2.4, (s) => { s.clang(26); s.toy('spring') }], [2.95, (s) => s.tock(0.5)], [3.5, (s) => s.thump(16)]],
    at(t, set, ware) {
      const hits = [1, 1.7, 2.4]
      const arm = 1.25 * Math.min(...hits.map((at) => (t < at ? 1 - ease(t, at - 0.13, at) : ease(t, at + 0.06, at + 0.42))))
      set(0, 3.9, TOP, BACK); set(1, 3.9, TOP + 2.3, BACK, { roll: -0.03 - arm })
      const blow = Math.max(...hits.map((at) => after(t, at, 0.22)))
      set(2, 0.1, TOP + 2.7, BACK + 1.1, { scale: blow ? 0.6 + (1 - blow) * 1.3 : 0, roll: t * 3 })
      for (let i = 0; i < 3; i++) { const far = clamp((t - 2.4) / 0.95) * 0.95; set(3 + i, (i - 1) * 3.4 * far, Math.max(TOP + 0.6, TOP + 1.6 + (5 + i) * far - 9 * far * far), BACK + 0.6 + 0.6 * far * (i - 1), { scale: far > 0 && t < 4.3 ? 1 : 0, pitch: far * 9, roll: far * 7 }) }
      const press = ease(t, 3.3, 3.5) - ease(t, 3.7, 4)
      set(6, 0, CEILING - (CEILING - TOP - HIGH * 0.6) * press, BACK, { scale: t > 2.9 && t < 4.1 ? 1 : 0 })
      set(7, 0.5, TOP + 1.2, BACK + 1.25, { scale: t > 3.5 && t < 4.7 ? 1 + 0.5 * after(t, 3.5, 0.2) : 0, roll: -0.25 })
      Object.assign(ware, { flat: ease(t, 0, 0.3) * (1 - 0.55 * Math.max(blow, after(t, 3.5, 0.3))), roll: 0.12 * Math.sin(t * 50) * blow })
    },
  },
  // cut out along the dotted line
  trim: {
    seconds: 4.6, says: 'Along the line. Always along the line. What is behind it is yours.', hops: [3],
    props: () => {
      const blades = (open: number): Draw => (q) => { for (const k of [-1, 1]) { const a = k * open; bar(q, [0, 0, 0], [Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0], 0.26, TIN); bar(q, [0, 0, 0], [-Math.cos(a) * 0.9, -Math.sin(a) * 0.9, 0], 0.22, RED); q.add(new T.TorusGeometry(0.42, 0.13, 6, 14).translate(-Math.cos(a) * 1.3, -Math.sin(a) * 1.3, 0), RED, 60) } }
      return [
        posed((q) => { q.add(new T.CircleGeometry(2.4, 28), paint('#14251f'), 90); hoop(q, 0, 0, 0.04, 2.4, '#7dffb0', 0.24, 0, 1, 28) }),
        posed((q) => { q.add(new T.CylinderGeometry(2.3, 2.3, 0.12, 28).rotateX(Math.PI / 2), paint('#2f6a5f'), 40); hoop(q, 0, 0, 0.08, 2.1, '#ff7ac0', 0.12, 0, 1, 28) }),
        posed(blades(0.06), blades(0.55)),
        ...Array.from({ length: 12 }, () => posed((q) => bar(q, [-0.34, 0, 0], [0.34, 0, 0], 0.18, glow('#fff3dc')))),
      ]
    },
    beats: [[0.1, (s) => s.serve('scribble')], ...[0.8, 1.05, 1.3, 1.55, 1.8, 2.05, 2.3].map((at): Act['beats'][number] => [at, (s) => s.click()]), [2.95, (s) => s.thump(8)], [3.1, (s) => s.toy('open')], [4.1, (s) => s.toy('back')]],
    at(t, set, ware) {
      const [y, v] = [TOP + 2.7, BACK - 0.6]
      const cut = ease(t, 0.7, 2.5)
      const fall = clamp((t - 2.55) / 0.4) ** 2 * (Math.PI / 2)
      set(0, 0, y, v, { scale: t < 2.5 ? 0 : 1 - ease(t, 4, 4.4) })
      // the piece that is left over tips forward, and nobody ever asks where those go
      set(1, 0, y - 2.4 + 2.4 * Math.cos(fall), v + 0.12 + 2.4 * Math.sin(fall), { scale: t < 0.3 || t > 3.4 ? 0 : 1 - ease(t, 3.05, 3.4), pitch: fall })
      const a = Math.PI / 2 - cut * Math.PI * 2
      set(2, Math.cos(a) * 2.4, y + Math.sin(a) * 2.4, v + 0.35, { scale: t > 0.5 && t < 2.6 ? 1 : 0, roll: a - Math.PI / 2, to: 0.5 + 0.5 * Math.sin(t * 25) })
      for (let i = 0; i < 12; i++) { const b = Math.PI / 2 - ((i + 0.5) / 12) * Math.PI * 2; set(3 + i, Math.cos(b) * 2.4, y + Math.sin(b) * 2.4, v + 0.25, { roll: b - Math.PI / 2, scale: t > 0.1 + i * 0.04 && cut < (i + 0.5) / 12 ? 1 : 0 }) }
      const out = ease(t, 3, 3.6)
      Object.assign(ware, { v: v - 0.4 + out * 1.4, y: TOP + 1.2 * (1 - ease(t, 3.4, 3.8)), scale: out })
    },
  },
  // it was asleep. It is not now
  donotfeed: {
    seconds: 5, says: 'Do not give it that. Well. Now it knows you.', hops: [1.7, 2],
    props: () => [
      posed((q) => { box(q, -1.9, 0, -1.5, 3.8, 3, 3, WOOD); for (const x of [-1.9, -0.7, 0.5, 1.6]) box(q, x, 0, 1.5, 0.3, 3, 0.14, SLAT); box(q, -1.5, 1.4, 1.52, 3, 0.9, 0.2, DARK) }),
      posed((q) => box(q, -2.1, 0, -1.7, 4.2, 0.35, 3.4, SLAT)),
      posed((q) => { for (const k of [-0.55, 0.55]) { q.add(new T.CircleGeometry(0.34, 14).translate(k, 0, 0), glow('#fffdf4'), 90); q.add(new T.CircleGeometry(0.15, 10).translate(k, 0, 0.02), paint('#1d1526'), 90) } }),
      posed((q) => { can(q, 0, 0, 0, 0.5, 0.18, paint('#d99a4e'), 12); for (const [x, z] of [[0.2, 0.1], [-0.2, 0.15], [0, -0.22]]) orb(q, x, 0.2, z, 0.08, DARK, 6) }),
      ...[0, 1, 2].map(() => posed((q) => orb(q, 0, 0, 0, 0.11, paint('#d99a4e'), 6))),
    ],
    beats: [[0.1, (s) => s.thump(6)], [0.7, (s) => s.serve('rustle')], [1.15, (s) => s.scratch()], [1.4, (s) => s.serve('rustle')], [1.75, (s) => { s.toy('spring'); s.clang(5) }], [2.45, (s) => s.thump(5)], [3.55, (s) => s.munch()]],
    at(t, set, ware) {
      const shake = t < 1.75 ? Math.max(after(t, 0.7, 0.3), after(t, 1.15, 0.6)) : 0
      const [u, tilt] = [2.2 + Math.sin(t * 60) * 0.12 * shake, Math.sin(t * 47) * 0.05 * shake]
      const up = 4 * (1 - ease(t, 0, 0.3)) + 4 * ease(t, 4.2, 4.7)
      set(0, u, TOP - up, BACK, { roll: tilt })
      const off = Math.max(0, t - 1.75)
      set(1, u + off * 6, TOP + 3 - (off ? 0 : up) + 9 * off - 13 * off * off, BACK - off * 3, { roll: tilt - off * 7, scale: off < 1.2 ? 1 : 0 })
      // it looks for where the way out is
      set(2, u + Math.sin(t * 3.2) * 0.5, TOP + 1.85, BACK + 1.75, { scale: t > 0.55 && t < 1.75 && (t * 1.7) % 1 > 0.12 ? 1 : 0 })
      const leap = clamp((t - 1.8) / 0.65)
      const hop = (at: number, high: number) => { const k = clamp((t - at) / 0.36); return high * 4 * k * (1 - k) }
      const [EATEN, c] = [3.5, clamp((t - 2.9) / 0.6)]
      set(3, -4 + 2.2 * c, TOP + 1.5 + 7 * c * (1 - c), BACK - 1.4 + 1.6 * c, { scale: t > 2.9 && t < EATEN ? 1 : 0, pitch: c * 9 })
      for (let i = 0; i < 3; i++) { const s = clamp((t - EATEN) / 0.6); set(4 + i, -1.8 + (i - 1) * 2 * s, Math.max(TOP + 0.1, TOP + 1.8 + 2.4 * s - 6 * s * s), BACK + 1.2 + s * 0.4, { scale: s > 0 && t < 4.4 ? 1 : 0 }) }
      const chew = t > EATEN && t < 4.4 ? Math.abs(Math.sin((t - EATEN) * 13)) * 0.16 : 0
      Object.assign(ware, { u: 2.2 - 4 * leap, y: TOP + 0.3 * (1 - leap) + 12 * leap * (1 - leap) + hop(2.6, 0.7) + hop(3.16, 1.1), scale: t < 1.78 ? 0 : 0.55 + 0.45 * leap, flat: 1 - 0.35 * after(t, 2.45, 0.25) - chew, yaw: Math.sin(t * 5) * 0.3 * leap })
    },
  },
  // it was only ever drawn. That is no reason
  overdue: {
    seconds: 4.8, says: 'The house was never built. This was. Mind the paper.', hops: [3.5],
    props: () => {
      // rolled up and open: the same faces, with next to no width to begin with
      const plan = (wide: number): Draw => (q) => {
        const line = glow('#dff0ff')
        box(q, -3 * wide, 0, -1.35, 6 * wide, 0.06, 2.7, paint('#3f6fb8'))
        for (let i = 0; i < 5; i++) box(q, (-2.4 + i * 1.2) * wide, 0.07, -1.1, 0.05 * wide, 0.02, 2.2, line, false)
        for (let i = 0; i < 3; i++) box(q, -2.8 * wide, 0.07, -0.9 + i * 0.9, 5.6 * wide, 0.02, 0.05, line, false)
      }
      const roll = (x: number): Draw => (q) => q.add(new T.CylinderGeometry(0.34, 0.34, 2.8, 14).rotateX(Math.PI / 2).translate(x, 0.34, 0), CREAM, 40)
      const tape = (high: number): Draw => (q) => { box(q, -0.5, 0, -0.4, 1, 0.9, 0.8, paint('#ffd84a')); box(q, -0.12, 0.9, 0, 0.24, high, 0.05, CREAM) }
      return [
        posed(plan(0.02), plan(1)), posed(roll(-0.36), roll(-3.1)), posed(roll(0.36), roll(3.1)),
        // how high it has to be
        posed(tape(0.1), tape(2.4)),
        posed((q) => { can(q, 0, 0, 0, 0.62, 0.3, RED, 14); can(q, 0, 0.3, 0, 0.22, 0.9, WOOD, 10); orb(q, 0, 1.4, 0, 0.42, WOOD, 10) }),
        ...Array.from({ length: 6 }, () => posed((q) => orb(q, 0, 0, 0, 0.34, CREAM, 8, 0.8))),
      ]
    },
    beats: [[0.2, (s) => s.toy('page')], [1.05, (s) => s.serve('scribble')], [1.7, (s) => s.serve('scribble')], [2.4, (s) => s.serve('tape')], [3.1, (s) => s.click()], [3.5, (s) => s.thump(14)]],
    at(t, set, ware) {
      const open = ease(t, 0.25, 0.85) * (1 - ease(t, 4.2, 4.7))
      for (let n = 0; n < 3; n++) set(n, -2.2, TOP, BACK, { to: open, scale: t < 4.75 ? 1 : 0 })
      const tools = 1 - ease(t, 3.9, 4.1)
      set(3, -4.2, TOP, BACK + 0.3, { to: ease(t, 2.4, 2.8) - ease(t, 3.05, 3.12), scale: ease(t, 2.1, 2.3) * tools })
      const stamp = ease(t, 3.3, 3.5) - ease(t, 3.65, 3.9)
      set(4, -0.2, TOP + 3.2 - 3.1 * stamp, BACK + 0.4, { scale: ease(t, 2.9, 3.1) * tools })
      const dust = after(t, 3.5, 0.55)
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; set(5 + i, -0.2 + Math.cos(a) * (0.7 + 1.3 * (1 - dust)), TOP + 0.2 + (1 - dust) * 0.5, BACK + 0.4 + Math.sin(a) * (0.5 + 0.8 * (1 - dust)), { scale: dust }) }
      // up out of the paper, a floor at a time
      const grown = 0.4 * ease(t, 1.05, 1.45) + 0.35 * ease(t, 1.65, 1.95) + 0.25 * ease(t, 2.05, 2.35)
      Object.assign(ware, { u: -2.2, scale: ease(t, 0.9, 1.1), flat: Math.max(0.02, grown) * (1 - 0.08 * after(t, 3.5, 0.25)), y: TOP + 0.08 })
    },
  },
  // no money. Both sides have to be sorry in the same amount
  swap: {
    seconds: 5, says: 'Even. It is never even. Quick, before it notices.', hops: [2.6],
    props: () => [
      posed((q) => { can(q, 0, 0, 0, 0.9, 0.35, GOLD, 14); can(q, 0, 0.35, 0, 0.2, 4, GOLD, 8); orb(q, 0, 4.5, 0, 0.34, GOLD) }),
      posed((q) => { bar(q, [0, 0, -2.6], [0, 0, 2.6], 0.26, GOLD); for (const k of [-2.6, 2.6]) orb(q, 0, 0, k, 0.24, GOLD, 8) }),
      ...[0, 1].map(() => posed((q) => { can(q, 0, -2.6, 0, 0.9, 0.22, GOLD, 16, 1.35); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; bar(q, [0, 0, 0], [Math.cos(a) * 1.25, -2.4, Math.sin(a) * 1.25], 0.06, GOLD) } })),
      posed((q) => { for (const [x, y, z, c, r] of [[-0.45, 0, 0.1, '#8fe6ff', 0.5], [0.4, 0, 0.3, '#ff9a6a', 0.44], [0.05, 0, -0.45, '#8fd66a', 0.48], [0, 0.7, 0, '#c08bff', 0.4]] as const) q.add(new T.IcosahedronGeometry(r, 0).translate(x, y + r, z), paint(c), 20) }),
      posed((q) => q.add(new T.IcosahedronGeometry(0.3, 0), paint('#ffd84a'), 20)),
    ],
    beats: [[0.1, (s) => s.thump(5)], [0.55, (s) => s.clang(5)], [1.2, (s) => s.clang(3)], [2.1, (s) => s.tock(0.8)], [2.6, (s) => s.toy('bell')], [3, (s) => s.toy('page')], [4, (s) => s.click()]],
    at(t, set, ware) {
      const [k, arm] = [0.76, 2.6 * 0.76]
      const base = TOP - 5.6 * (1 - ease(t, 0, 0.35) * (1 - ease(t, 4.55, 5)))
      const v = BACK + 0.2
      // the one side, the other side, and a pebble that settles it
      const swing = Math.sin(t * 4.4) * 0.16 * clamp(1 - (t - 0.5) / 2.2) - 0.2 * ease(t, 0.5, 0.8) + 0.2 * ease(t, 2.1, 2.5)
      const turn = Math.PI * (0.5 + ease(t, 2.9, 3.8))
      set(0, 0, base, v, { scale: k }); set(1, 0, base + 4.5 * k, v, { yaw: turn, pitch: swing, scale: k })
      const end = (side: number) => ({ u: Math.sin(turn) * side * arm * Math.cos(swing), y: base + 4.5 * k - Math.sin(swing) * side * arm, v: v + Math.cos(turn) * side * arm * Math.cos(swing) })
      const [mine, theirs] = [end(1), end(-1)]
      set(2, mine.u, mine.y, mine.v, { scale: k }); set(3, theirs.u, theirs.y, theirs.v, { scale: k })
      const plate = -2.36 * k
      set(4, mine.u, mine.y + plate, mine.v, { scale: k * ease(t, 0.35, 0.55) * (1 - ease(t, 4.1, 4.4)) })
      const fall = clamp((t - 1.75) / 0.35)
      set(5, mine.u + 0.4, mine.y + plate + 0.85 + 3 * (1 - fall * fall), mine.v + 0.3, { scale: t > 1.75 && t < 4.2 ? k : 0, pitch: fall * 5 })
      Object.assign(ware, { u: theirs.u, y: theirs.y + plate + (t > 2 ? TOP - base : 0), v: theirs.v, scale: ease(t, 0.35, 0.55) * 0.66 })
    },
  },
}

/** What the crowd of a world has to have room for. */
export const HANDS = 60
type Place = { id: StoreId; x: number; z: number; /** Which way the counter looks: 1 to +z, or -1. */ k: number; keeper: Stage['folk'][number]; /** What stands in its window. */ window: { id: Bought; o: ReturnType<typeof showpiece> }[] }
export function handOver(s: Stage, live: Troupe, sound: Sound) {
  type Spot = Place & { from: number; many: number }
  const all: Partial<Record<StoreId, Spot>> = {}
  let on: { p: Spot; t: number; o: ReturnType<typeof showpiece>; scale: number; next: number; over: { x: number; y: number; z: number } | null } | null = null
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const hide = (p: Spot) => { for (let i = 0; i < p.many; i++) live.set(p.from + i, p.x, -50, p.z, 0, 0) }
  const stands = (p: Spot) => s.high(p.keeper.x, p.keeper.z)
  function finish() {
    if (!on) return
    const { p, o } = on
    hide(p)
    p.keeper.alien.root.position.y = stands(p)
    // it is in one's bag, and its stand in the window stays empty
    o.root.removeFromParent()
    o.dispose()
    on = null
  }
  s.turns.push((dt) => {
    if (!on) return
    const { p, o } = on
    const act = ACTS[p.id]
    const t = (on.t += dt)
    if (Math.hypot(s.me.x - p.x, s.me.z - (p.z - p.k * 10)) > 26) return finish()
    while (on.next < act.beats.length && act.beats[on.next][0] <= t) act.beats[on.next++][1](sound)
    const turn = p.k > 0 ? 0 : Math.PI
    const ware: Ware = { u: 0, y: TOP, v: BACK + 0.2, yaw: 0, roll: 0, scale: 1, flat: 1 }
    act.at(Math.min(t, act.seconds), (n, u, y, v, { yaw = 0, scale = 1, to = 0, pitch = 0, roll = 0 } = {}) => live.set(p.from + n, p.x + u * p.k, y, p.z + v * p.k, turn + yaw, scale, to, pitch, roll), ware)
    p.keeper.alien.root.position.y = stands(p) + Math.max(0, ...act.hops.map((at) => (t >= at && t < at + 0.3 ? Math.sin(((t - at) / 0.3) * Math.PI) * 0.6 : 0)))
    o.tick(dt, IDLE)
    const at = { x: p.x + ware.u * p.k, y: ware.y, z: p.z + ware.v * p.k }
    const over = clamp((t - act.seconds) / OVER)
    if (over > 0) {
      if (!on.over) { on.over = at; sound.serve('rustle') }
      const k = over * over * (3 - 2 * over)
      Object.assign(at, { x: at.x + (s.me.x - at.x) * k, y: at.y + (2.2 - at.y) * k + 6 * k * (1 - k), z: at.z + (s.me.z - at.z) * k })
      ware.scale *= 1 - 0.8 * k
    }
    const size = Math.max(0.001, on.scale * ware.scale)
    o.root.visible = ware.scale > 0.01
    o.root.position.set(at.x, at.y, at.z)
    o.root.rotation.set(0, turn + Math.PI + ware.yaw + over * 3, -ware.roll)
    o.root.scale.set(size, size * Math.max(0.02, ware.flat), size)
    if (over >= 1) finish()
  })
  return {
    /** One of the stores, while the street is made. */
    add(p: Place) {
      const poses = ACTS[p.id].props()
      const from = poses.map((q) => live.add(q))[0]
      hide((all[p.id] = { ...p, from, many: poses.length }))
    },
    /** What was bought there, on its way. Gives back what is said to it, or nothing if there is nothing to watch. */
    sold(id: StoreId, what: Bought): string | null {
      const p = all[id]
      if (!p) return null
      finish()
      const n = p.window.findIndex((w) => w.id === what)
      const shown = n < 0 ? null : p.window.splice(n, 1)[0].o
      if (calm.matches) { shown?.root.removeFromParent(); shown?.dispose(); return null }
      const o = shown ?? showpiece(what)
      if (!shown) s.root.add(o.root)
      on = { p, t: 0, o, scale: o.root.scale.x, next: 0, over: null }
      p.keeper.talk = ACTS[id].seconds
      return ACTS[id].says
    },
    /** Whether there is something to watch, and an end to it for whoever has seen it. */
    busy: () => !!on,
    finish,
  }
}
