/**
 * Where Sugarfall ends: at a railway, behind a fence of candy canes. The train comes out of one sundae, goes all the way around the meadows and into
 * another one, and the cliff is behind both. What is past the rails is open country, to look at.
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { round } from '@/rules/places/bounds'
import type { Corner } from '@/engine/paint/solid'
import type { Steps } from '@/engine/render/warm'
import { pick, type Stage } from '@/game/places/towns'
import { bar } from '@/scene/space/surface'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, loop, paint, type Pile, poly, posed, say, type Sign, troupe, vivid } from '@/scene/kit/kit'

const MID = -120
/** How far out the fence is, and the rails; and the angle at which those go into a sundae, with 0 at the front. */
const [FENCE, RAILS, MOUTH] = [406, 420, 2.5]
const [WHITE, RED, CHOCO, PINK, MINT, LEMON, GINGER, CREAM, LILAC, SKY, INK] = ['#fffaf2', '#e8384f', '#6e3b28', '#ff7ab5', '#7fe8c4', '#ffd05c', '#c07a42', '#ffe9c8', '#a98bff', '#7ac8ff', '#3a2430'].map(paint)
const at = (r: number, a: number, y = 0): Corner => [Math.sin(a) * r, y, MID + Math.cos(a) * r]

/** A cane, with its stripes. */
const cane: Draw = (q) => {
  const line: Corner[] = [[0, 0, 0], [0, 2, 0], [0, 4, 0], [0, 6, 0], [0, 7.6, 0], [0.5, 8.7, 0], [1.5, 9.1, 0], [2.5, 8.7, 0], [2.9, 7.6, 0]]
  line.slice(1).forEach((p, i) => bar(q, line[i], p, 0.85, i % 2 ? RED : WHITE))
}
/** Marshmallow on four sticks, which grazes. */
const sheep = (down: boolean): Draw => (q) => {
  for (const [x, y, z, r] of [[0, 3, 0, 1.9], [0.9, 3.5, 1.1, 1.3], [-0.9, 3.5, 1.1, 1.3], [0.9, 3.5, -1, 1.3], [-0.9, 3.5, -1, 1.3], [0, 4.3, 0, 1.3]]) orb(q, x, y, z, r, WHITE, 9)
  for (const x of [-0.9, 0.9]) for (const z of [-1.2, 1.2]) bar(q, [x, 0, z], [x, 2, z], 0.3, CHOCO)
  const [y, z] = down ? [1.3, -3.1] : [4, -2.8]
  orb(q, 0, y, z, 0.9, PINK, 9); for (const k of [-1, 1]) { orb(q, k * 0.4, y + 0.3, z - 0.75, 0.17, INK, 6); orb(q, k * 0.95, y + 0.4, z + 0.2, 0.4, PINK, 7, 0.6) }
}
const mill: Draw = (q, f) => {
  q.add(new T.CylinderGeometry(8, 12, 40, 8).translate(0, 20, 0), GINGER, 20); q.add(new T.ConeGeometry(10, 12, 8).translate(0, 46, 0), RED, 20)
  for (const y of [12, 26, 39]) q.add(new T.CylinderGeometry(12.5 - y * 0.1, 12.7 - y * 0.1, 1.6, 8, 1, true).translate(0, y, 0), WHITE, 20)
  box(q, -2.6, 0, 10, 5.2, 8, 2, CHOCO); for (const y of [17, 31]) { box(q, -1.8, y, 11 - y * 0.1, 3.6, 4.4, 1, LEMON); f.line([0, y, 12.1 - y * 0.1], [0, y + 4.4, 12.1 - y * 0.1]) }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; orb(q, Math.sin(a) * 9.6, 40.6, Math.cos(a) * 9.6, 1.1, [PINK, MINT, LEMON, SKY][i % 4], 7) }
}
/** Four wafers on a hub, seen from the front. */
const sails: Draw = (q) => {
  orb(q, 0, 0, 0, 1.8, PINK, 9)
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; const p = (u: number, v: number): Corner => [Math.cos(a) * u - Math.sin(a) * v, Math.sin(a) * u + Math.cos(a) * v, 0.4]; bar(q, [0, 0, 0], p(25, 0), 0.7, CHOCO); poly(q, [p(5, 0), p(25, 0), p(25, 6), p(5, 5)], CREAM); for (let k = 9; k < 25; k += 4) q.line(p(k, 0), p(k, 5.6)) }
}
/** Spun sugar, on a stick as thick as a trunk. */
const fluff = (c: T.Color): Draw => (q) => { bar(q, [0, 0, 0], [0, 12, 0], 0.9, WHITE); for (const [x, y, z, r] of [[0, 14, 0, 5], [3, 16, 1, 3.6], [-3, 16.6, 0.6, 3.8], [0.4, 19, -1, 3.8], [0, 15, -3, 3.4]]) orb(q, x, y, z, r, c, 10) }

const engine: Draw = (q) => {
  box(q, -3.6, 1.6, -9, 7.2, 1.4, 18, CHOCO); q.add(new T.CylinderGeometry(3, 3, 11, 16).rotateX(Math.PI / 2).translate(0, 6, -3), RED, 40); q.add(new T.CylinderGeometry(3.2, 3.2, 1, 16).rotateX(Math.PI / 2).translate(0, 6, -8.6), WHITE, 40); orb(q, 0, 6, -9.3, 1, LEMON, 9)
  box(q, -3.6, 3, 3, 7.2, 8, 6, MINT); box(q, -4.4, 11, 2.2, 8.8, 1.2, 7.6, WHITE); can(q, 0, 8.6, -6, 1, 3.6, LEMON, 12, 1.8); orb(q, 0, 9.4, -1, 1.3, PINK, 9)
  for (const k of [-1, 1]) { poly(q, [[k * 3.65, 6, 4], [k * 3.65, 6, 8], [k * 3.65, 9.6, 8], [k * 3.65, 9.6, 4]], SKY); for (const z of [-6, -1, 5.6]) q.add(new T.CylinderGeometry(1.8, 1.8, 0.7, 14).rotateZ(Math.PI / 2).translate(k * 3.5, 1.8, z), WHITE, 40) }
}
/** A wagon, with something on it in a heap. */
const wagon = (c: T.Color, load: T.Color[]): Draw => (q) => {
  box(q, -3.6, 1.6, -7, 7.2, 1, 14, CHOCO); for (const k of [-1, 1]) { box(q, k * 3.3 - 0.3, 2.6, -7, 0.6, 4, 14, c); box(q, -3.6, 2.6, k * 6.7 - 0.3, 7.2, 4, 0.6, c); for (const z of [-4.4, 4.4]) q.add(new T.CylinderGeometry(1.7, 1.7, 0.7, 14).rotateZ(Math.PI / 2).translate(k * 3.5, 1.7, z), WHITE, 40) }
  for (let i = 0; i < 12; i++) orb(q, ((i * 7) % 5) - 2, 6.4 + (i % 3) * 0.8, -5.2 + i * 0.95, 1.7, load[i % load.length], 8)
}

/** free: whether so much fits there. Nothing stands in the stream, in a street or in a hill of ice cream. */
export function* edges(s: Stage, far: Pile, signs: Sign[], free: (x: number, z: number, r: number) => boolean): Steps {
  s.bound(round(0, MID, FENCE - 1, 72), 'The Sugar Line: no crossing. The rest of the country is for looking at, and for dentists')
  const many = 88
  const post = (i: number) => -MOUTH + (i / many) * MOUTH * 2
  for (let i = 0; i <= many; i++) { const [x, y, z] = at(FENCE, post(i)); far.put(cane, x, y, z, post(i) + (i % 2 ? Math.PI : 0), 0.94 + (i % 3) * 0.06) }
  far.put((q) => {
    for (let i = 0; i < many; i++) for (const [h, c] of [[2.4, WHITE], [5.2, PINK]] as const) {
      const [a, b] = [at(FENCE, post(i), h), at(FENCE, post(i + 1), h)]
      const m: Corner = [(a[0] + b[0]) / 2, h - 0.9, (a[2] + b[2]) / 2]
      bar(q, a, m, 0.42, c); bar(q, m, b, 0.42, c)
    }
    // the bed of it is cocoa, the sleepers are wafers, and the rails are licorice
    const n = 190
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => -MOUTH + (k / n) * MOUTH * 2)
      q.triangles([at(RAILS - 8, a, 0.1), at(RAILS - 5, a, 1.3), at(RAILS - 5, b, 1.3), at(RAILS - 8, a, 0.1), at(RAILS - 5, b, 1.3), at(RAILS - 8, b, 0.1), at(RAILS - 5, a, 1.3), at(RAILS + 5, a, 1.3), at(RAILS + 5, b, 1.3), at(RAILS - 5, a, 1.3), at(RAILS + 5, b, 1.3), at(RAILS - 5, b, 1.3), at(RAILS + 5, a, 1.3), at(RAILS + 8, a, 0.1), at(RAILS + 8, b, 0.1), at(RAILS + 5, a, 1.3), at(RAILS + 8, b, 0.1), at(RAILS + 5, b, 1.3)], CHOCO)
      bar(q, at(RAILS - 4.4, a, 1.6), at(RAILS + 4.4, a, 1.6), 1.1, CREAM)
      for (const k of [-3, 3]) bar(q, at(RAILS + k, a, 2.2), at(RAILS + k, b, 2.2), 0.5, INK)
    }
    // where it goes into the ice cream there is a doughnut, as a portal would have
    for (const k of [-1, 1]) { const a = 2.34; const [x, , z] = at(RAILS, k * a); q.add(new T.TorusGeometry(10, 3, 10, 26).rotateY(k * a + Math.PI / 2).translate(x, 6, z), PINK, 60); for (let i = 0; i < 16; i++) { const u = (i / 16) * Math.PI * 2; const [dx, dz] = [Math.sin(k * a), Math.cos(k * a)]; orb(q, x + dx * Math.cos(u) * 12.6, 6 + Math.sin(u) * 12.6, z + dz * Math.cos(u) * 12.6, 0.7, [WHITE, MINT, LEMON, SKY][i % 4], 6) } }
  })
  const gate = at(FENCE - 2, 0.24)
  signs.push({ text: 'THE SUGAR LINE. DO NOT LICK THE RAILS', high: 1.9, ink: '#fffaf2', under: '#e8384f', at: [gate[0], 11.6, gate[2]], turn: 0.24 + Math.PI, most: 34 })
  far.put((q) => { for (const k of [-16, 16]) bar(q, [k, 0, 0], [k, 13, 0], 0.8, WHITE) }, gate[0], 0, gate[2] + 0.6, 0.24)
  s.act(gate[0], gate[2] - 4, 10, 'E: wait for the train', () => say(pick(['It is on time. It has no stops, so that is easy', 'The driver waves. The driver is a biscuit', 'It carries sugar to where the sugar comes from'])))
  yield

  // ---------- the meadows, between the town and the fence ----------
  const roll = dice(404)
  const spots: [number, number][] = []
  const spot = (r: number): [number, number] | null => {
    for (let i = 0; i < 40; i++) { const [a, d] = [roll() * 6.283, 130 + Math.sqrt(roll()) * 250]; const [x, , z] = at(d, a); if (d + r < FENCE - 8 && free(x, z, r) && spots.every(([u, v]) => Math.hypot(u - x, v - z) > r + 12)) { spots.push([x, z]); return [x, z] } }
    return null
  }
  const mills = [spot(26), spot(26), spot(26)].filter((p) => !!p)
  for (const [x, z] of mills) { far.put(mill, x, 0, z, Math.atan2(-x, MID - z)); s.wall(x, z, 20, 20, 46) }
  const woods = [PINK, SKY, LILAC, MINT].map(fluff)
  for (let i = 0; i < 46; i++) { const p = spot(8); if (!p) break; far.put(woods[i % 4], p[0], 0, p[1], roll() * 6, 0.8 + roll() * 0.9); s.wall(p[0], p[1], 2, 2, 12) }
  // fields, with what grows in rows: gumdrops, and things on sticks
  for (let i = 0; i < 9; i++) {
    const p = spot(24); if (!p) break
    const c = [RED, LEMON, MINT, LILAC][i % 4]
    far.put((q) => { for (let u = -2; u <= 2; u++) { box(q, -18, 0, u * 6 - 1.4, 36, 0.5, 2.8, CHOCO, false); for (let v = -4; v <= 4; v++) orb(q, v * 4, 0.6, u * 6, 1.2, c, 8, 1.1) } }, p[0], 0, p[1], roll() * 3)
  }
  yield

  const live = troupe(s.root, 64, { dress: vivid(0.24) })
  const flock = posed(sheep(false), sheep(true))
  const herds = [spot(20), spot(20), spot(20), spot(20), spot(20)].filter((p) => !!p)
  const all = herds.flatMap(([x, z], h) => Array.from({ length: 7 }, () => ({ i: live.add(flock), x: x + (roll() - 0.5) * 36, z: z + (roll() - 0.5) * 36, face: roll() * 6, beat: roll() * 9 + h })))
  const turning = mills.map(([x, z]) => { const a = Math.atan2(-x, MID - z); return { i: live.add(posed(sails)), x: x + Math.sin(a) * 11, z: z + Math.cos(a) * 11, a } })
  const train = [engine, wagon(PINK, [RED, LEMON, MINT]), wagon(MINT, [WHITE, CREAM]), wagon(LEMON, [LILAC, SKY]), wagon(SKY, [RED, PINK]), wagon(PINK, [CHOCO, GINGER]), wagon(LILAC, [LEMON, WHITE])].map((d) => live.add(posed(d)))
  const puff = posed((q) => { orb(q, 0, 0, 0, 2, WHITE, 9); orb(q, 1.4, 0.6, 0.4, 1.4, PINK, 8) })
  const steam = Array.from({ length: 9 }, () => live.add(puff))
  const way = loop([...Array.from({ length: 50 }, (_, i) => at(RAILS, -MOUTH + (i / 49) * MOUTH * 2, 1.6)), at(RAILS - 60, MOUTH + 0.3, 1.6), at(RAILS - 90, Math.PI, 1.6), at(RAILS - 60, -MOUTH - 0.3, 1.6)], 0.3)
  s.turns.push((_, t) => {
    for (const o of all) live.set(o.i, o.x, 0, o.z, o.face + Math.sin(t * 0.13 + o.beat) * 0.7, 0.9 + (o.i % 3) * 0.08, Math.max(0, Math.min(1, Math.sin(t * 0.5 + o.beat) * 3)))
    for (const o of turning) live.set(o.i, o.x, 44, o.z, o.a, 1, 0, 0, t * 0.5)
    // it runs under the cliff as well, where nobody sees it
    const seen = (p: { x: number; z: number }) => (Math.abs(Math.atan2(p.x, p.z - MID)) < MOUTH - 0.03 ? 1 : 0)
    train.forEach((i, n) => { const p = way.at(way.long + ((t * 46) % way.long) - n * 16.4); live.set(i, p.x, p.y, p.z, p.yaw, seen(p), 0, 0, Math.sin(t * 5 + n) * 0.01) })
    steam.forEach((i, n) => { const age = ((t * 1.1 + n) % 9) / 9; const p = way.at(way.long + (((t - age * 8.2) * 46) % way.long) + 6); live.set(i, p.x, p.y + 12 + age * 22, p.z, n, seen(p) * (0.5 + Math.sin(age * Math.PI) * 1.5)) })
    live.moved()
  })
  yield* live.ready()
  live.build()
}
