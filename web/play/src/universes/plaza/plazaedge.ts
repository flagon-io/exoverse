/**
 * Where Zorbo Plaza ends: at the ring road. It stands on legs around the mall and all of its parking, everybody on it is looking for the way in, and
 * under it is one long fence of ads. What is past that is a city, to look at.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import { made } from '@/engine/paint/finishes'
import type { Corner } from '@/engine/paint/solid'
import type { Steps } from '@/engine/render/warm'
import { pick, type Stage } from '@/game/places/towns'
import { bar } from '@/scene/space/surface'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, loop, paint, Pile, poly, posed, say, type Sign, troupe, vivid } from '@/scene/kit/kit'
import { BRIGHT, EMBLEMS, RIDES } from './plazaparts'

const [C, WIDE, FRONT, ROUND] = [-112, 192, 186, 50]
/** The line around all of it, so far out from where one can't go on: straight along the parking, and round behind the mall. */
export function ringRoad(out = 0): Point[] {
  const [q, r, w]: [Point[], number, number] = [[], ROUND + out, WIDE - ROUND]
  const arc = (x: number, z: number, d: number, from: number, to: number, n: number) => { for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; q.push([x + Math.sin(a) * d, z + Math.cos(a) * d]) } }
  arc(w, FRONT - ROUND, r, 0, Math.PI / 2, 7)
  for (let i = 1; i < 8; i++) q.push([WIDE + out, FRONT - ROUND - ((FRONT - ROUND - C) * i) / 8])
  arc(0, C, WIDE + out, Math.PI / 2, Math.PI * 1.5, 30)
  for (let i = 1; i < 8; i++) q.push([-WIDE - out, C + ((FRONT - ROUND - C) * i) / 8])
  arc(-w, FRONT - ROUND, r, -Math.PI / 2, 0, 7)
  for (let i = 1; i < 10; i++) q.push([-w + (2 * w * i) / 10, FRONT + out])
  return q
}
const [INK, POST, LANE, EDGE, WHITE, GOLD, STEEL] = ['#2a2050', '#8f7fd0', '#4a3f74', '#efe4f8', '#fff6ff', '#ffc93a', '#9d97c0'].map(paint)
const ADS = ['GRAVITY: NOW WITH LESS', 'HAVE YOU TRIED ANOTHER YOU?', 'SOUP. YOU KNOW YOU WANT TO', 'LOST? SO IS EVERYBODY', 'LAWYERS FOR CLONES', 'THE MALL ENDS HERE. THE SAVINGS DO NOT', 'TEETH, WHILE YOU WAIT', 'SLEEP IS FOR THE ONE-BRAINED', 'YOUR AD COULD BE LOOKING AT YOU', 'BUY TWO MOONS, GET A TIDE', 'DIVORCE A TIMELINE', 'HATS. AGAIN']
const HIGH = 24

/** A tree from wherever: a trunk that could not decide, and balls on it. */
const tree = (c: T.Color, seed: number): Draw => (q) => {
  const roll = dice(seed)
  let at: Corner = [0, 0, 0]
  for (let i = 0; i < 4; i++) { const to: Corner = [at[0] + (roll() - 0.5) * 3, at[1] + 3.6, at[2] + (roll() - 0.5) * 3]; bar(q, at, to, 1 - i * 0.16, POST); at = to; if (i) orb(q, to[0] + (roll() - 0.5) * 6, to[1] + 1, to[2] + (roll() - 0.5) * 6, 2.2 + roll() * 1.4, c, 10, 0.8) }
  orb(q, at[0], at[1] + 1.4, at[2], 3.4, c, 12, 0.8)
}

export function* edges(s: Stage, far: Pile, shine: Pile, signs: Sign[]): Steps {
  s.bound(ringRoad(), 'A sign says NO EXIT, and under it: NO, REALLY. The rest of Zorbo is by car only')
  const [inner, mid, outer] = [1.5, 12, 22].map((o) => ringRoad(o))
  const n = inner.length
  far.put((q) => {
    const road = made('ashlar', '#5a4f8a', { size: 6 })
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const [a, b, c, d] = [inner[i], inner[j], outer[j], outer[i]]
      const quad = (p: Point, r: Point, y0: number, y1: number, col: T.Color) => q.triangles([[p[0], y0, p[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [p[0], y0, p[1]], [r[0], y1, r[1]], [p[0], y1, p[1]]], col)
      const flat = (y: number, col: T.Color) => q.triangles([[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [a[0], y, a[1]], [c[0], y, c[1]], [d[0], y, d[1]]], col)
      flat(HIGH, road); flat(HIGH - 3, LANE)
      for (const [p, r] of [[a, b], [d, c]]) { quad(p, r, HIGH - 3, HIGH + 3, i % 2 ? EDGE : paint('#dccdf0')); q.line([p[0], HIGH + 3, p[1]], [r[0], HIGH + 3, r[1]]); q.line([p[0], HIGH - 3, p[1]], [r[0], HIGH - 3, r[1]]) }
      // the fence under it, in panels, each of them for sale
      const color = paint(BRIGHT[(i * 5) % 8])
      quad(a, b, 0, 1.4, INK); quad(a, b, 1.4, 15, color); quad(a, b, 15, 16, WHITE); q.line([a[0], 16, a[1]], [b[0], 16, b[1]]); q.line([a[0], 0, a[1]], [a[0], 16, a[1]])
      quad(d, c, 0, 16, LANE)
      const [u, v] = mid[i]
      if (i % 2) { can(q, u, 0, v, 3, HIGH - 3, POST, 12, 4.4); can(q, u, 0, v, 4.4, 2, INK, 12) }
      // a lamp at every other joint, which leans over the road
      if (i % 2 === 0) { const [x, z] = d; const [k, m] = [(u - x) / 10, (v - z) / 10]; bar(q, [x, HIGH, z], [x, HIGH + 15, z], 0.5, STEEL); bar(q, [x, HIGH + 15, z], [x + k * 5, HIGH + 17, z + m * 5], 0.4, STEEL) }
    }
  })
  shine.put((q) => { for (let i = 0; i < n; i++) { const [a, b, [x, z], [u, v]] = [mid[i], mid[(i + 1) % n], outer[i], mid[i]]; for (const k of [0.1, 0.6]) bar(q, [a[0] + (b[0] - a[0]) * k, HIGH + 0.15, a[1] + (b[1] - a[1]) * k], [a[0] + (b[0] - a[0]) * (k + 0.25), HIGH + 0.15, a[1] + (b[1] - a[1]) * (k + 0.25)], 0.5, GOLD); if (i % 2 === 0) orb(q, x + (u - x) * 0.5, HIGH + 16.4, z + (v - z) * 0.5, 1.1, paint('#fff3b0'), 8) } })
  yield
  for (let i = 0, at = 0; i < n; i += 2) {
    const [a, b] = [inner[i], inner[(i + 1) % n]]
    const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    // its front looks in
    let turn = Math.atan2(b[1] - a[1], -(b[0] - a[0])); let [u, v] = [Math.sin(turn), Math.cos(turn)]
    if (u * -x + v * (C * 0.3 - z) < 0) [turn, u, v] = [turn + Math.PI, -u, -v]
    if (Math.abs(x) < 24 && z > 0) continue
    if (i % 6 === 4) far.put((q) => EMBLEMS[(i * 7) % 12](q, WHITE), x + u * 0.8, 8, z + v * 0.8, turn, 1.5)
    else signs.push({ text: ADS[at++ % ADS.length], high: 3.4, ink: '#fff6ff', under: '#2a2050', at: [x + u * 0.7, 8.6, z + v * 0.7], turn, most: long - 2 })
  }
  // the way out, which is closed
  far.put((q) => {
    for (const k of [-1, 1]) { box(q, k * 17 - 2.5, 0, -2, 5, 11, 4, POST); box(q, k * 17 - 3, 11, -2.5, 6, 1, 5, GOLD); orb(q, k * 17, 13, 0, 1.2, paint('#ff5a6a'), 8) }
    for (let i = 0; i < 7; i++) box(q, -14.5 + i * 4.15, 4, -0.4, 4.15, 1.4, 0.8, i % 2 ? WHITE : paint('#ff5a6a'), false)
  }, 0, 0, FRONT - 5)
  s.wall(0, FRONT - 5, 42, 5, 12)
  signs.push({ text: 'NO EXIT', high: 3, ink: '#fff6ff', under: '#d8344a', at: [0, 14.4, FRONT - 7.2], turn: Math.PI }, { text: 'NO, REALLY', high: 1.5, ink: '#2a2050', under: '#ffc93a', at: [0, 11, FRONT - 7.2], turn: Math.PI })
  s.act(0, FRONT - 12, 9, 'E: ask about the exit', () => say(pick(['The barrier thinks about it. It goes up an inch, and down two', '“Your ticket is for another day.” It doesn’t say which', 'It wants $9,114, for parking. You came on foot'])))
  yield

  // between the mall and the road: what somebody planted, so that it would look like less of a parking lot
  const roll = dice(77)
  const kinds = ['#7be06a', '#ff8fc4', '#5fd8e0', '#ffb84a'].map((c, i) => tree(paint(c), i + 3))
  const bed: Draw = (q) => { can(q, 0, 0, 0, 5, 1.6, EDGE, 16); can(q, 0, 1.6, 0, 4.6, 0.3, paint('#5f9f7a'), 16); for (let i = 0; i < 9; i++) orb(q, Math.cos(i * 2.4) * 3.4, 2.4, Math.sin(i * 2.4) * 3.4, 0.7, paint(BRIGHT[i % 8]), 7) }
  const plant = (x: number, z: number) => { far.put(bed, x, 0.1, z); far.put(kinds[Math.floor(roll() * 4)], x, 1.6, z, roll() * 6, 0.85 + roll() * 0.4); s.wall(x, z, 8, 8, 12) }
  for (let i = 0; i < 15; i++) { const a = 1 + (i / 14) * (Math.PI * 2 - 2); plant(Math.sin(a) * 177, C + Math.cos(a) * 177) }
  for (const k of [-1, 1]) for (const z of [84, 126]) for (const x of [50, 100, 150]) plant(k * x, z)
  // lamps along the way in
  for (const k of [-1, 1]) for (let z = 56; z < 172; z += 38) { far.put((q) => { can(q, 0, 0, 0, 1, 1.4, INK, 10); bar(q, [0, 1, 0], [0, 15, 0], 0.5, POST); bar(q, [0, 15, 0], [-k * 3, 16, 0], 0.4, POST) }, k * 19, 0.1, z); shine.put((q) => orb(q, -k * 3, 15.4, 0, 1.2, paint('#fff3b0'), 9), k * 19, 0.1, z); s.wall(k * 19, z, 1.6, 1.6, 15) }
  yield

  // the city past it: low streets between the towers, so that they stand in something
  const tint = ['#8f7fd0', '#6f8fd0', '#b07fc8', '#5f9fb8', '#c88fa8'].map(paint)
  for (let i = 0; i < 120; i++) {
    const a = i * 2.39996
    const r = 250 + Math.sqrt(i / 120) * 205
    const [x, z] = [Math.sin(a) * r, C + Math.cos(a) * r]
    if (Math.abs(x) < WIDE + 42 && z > C && z < FRONT + 42) continue
    const [w, d, h] = [16 + roll() * 16, 16 + roll() * 16, 18 + roll() * 46]
    far.put((q, f) => {
      box(q, -w / 2, 0, -d / 2, w, h, d, tint[i % 5], true, paint(BRIGHT[i % 8]).lerp(tint[i % 5], 0.5))
      for (const k of [-1, 1]) for (let y = 6; y < h - 4; y += 8) poly(q, [[-w / 2 + 2, y, k * (d / 2 + 0.1)], [w / 2 - 2, y, k * (d / 2 + 0.1)], [w / 2 - 2, y + 3, k * (d / 2 + 0.1)], [-w / 2 + 2, y + 3, k * (d / 2 + 0.1)]], roll() < 0.4 ? GOLD : INK, false)
      if (i % 3 === 0) { can(q, 0, h, 0, w * 0.2, 6, STEEL, 10); orb(q, 0, h + 6, 0, w * 0.2, paint(BRIGHT[(i * 3) % 8]), 8) } else if (i % 3 === 1) { bar(q, [0, h, 0], [0, h + 12, 0], 0.5, INK); f.line([-3, h + 9, 0], [3, h + 9, 0]) }
    }, x, 0, z, a)
  }
  yield

  // everybody who is still looking for the way in
  const kindsOf = Object.values(RIDES)
  const cars = Array.from({ length: 8 }, (_, i) => posed(kindsOf[i % kindsOf.length](BRIGHT[(i * 3) % 8], BRIGHT[(i * 5 + 2) % 8])))
  const lanes = [7, 17].map((o, i) => { const p = ringRoad(o).map(([x, z]): Corner => [x, HIGH + 0.2, z]); return loop(i ? p.reverse() : p, 0.3) })
  const busy = troupe(s.root, 44, { dress: vivid(0.3) })
  const all = Array.from({ length: 44 }, (_, i) => { const way = lanes[i % 2]; return { i: busy.add(cars[(i * 3) % 8]), way, at: ((i >> 1) / 22 + (i % 5) * 0.004) * way.long } })
  // they all go at one pace, as in any jam, which comes and goes
  let gone = 0
  s.turns.push((dt, t) => { gone += dt * (17 + 9 * Math.sin(t * 0.3)); for (const c of all) { const p = c.way.at(c.at + gone); busy.set(c.i, p.x, p.y, p.z, p.yaw, 0.62) } busy.moved() })
  yield* busy.ready()
  busy.build()
}
