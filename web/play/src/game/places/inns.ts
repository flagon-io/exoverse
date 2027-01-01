/**
 * An old landing of the bridge, and the inn at it: a round of steps, a marker with the world on top, what still stands of the bridge, and next
 * to it a house in which there was always soup. What is where, and who is there, is in rules/space/inns.ts.
 */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import { BANDS, innAt, type Inn, NAMES, scrapAt, stateOf, TOKEN } from '@/rules/space/inns'
import type { Site } from '@/rules/space/planets'
import { knows } from '@/rules/story/story'
import { still } from '@/scene/earth/land'
import type { Form } from '@/scene/people/aliens'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar, type Land, lookOf, ring, thing } from '@/scene/space/surface'
import { can, orb } from '@/scene/kit/exoparts'
import { box, paint, Pile, say, type Sign, letter } from '@/scene/kit/kit'
import { deed, story } from '@/state/story'
import { type Around, type Maker, pick, type Stage } from './towns'
import { twilight } from './twilight'

const [INK, STONE, BEAM, BARK, CLOTH, TIN, BOWL, GOLD, DEAD] = ['#2b2438', '#c9c4b8', '#7a4c34', '#c98a54', '#f4ecdc', '#aab4bc', '#d8402f', '#ffd98a', '#4a4468'].map(paint)

// ---------- the bridge ----------
/** The steps, and where the bridge begins on them. */
const FOOT: Corner = [38, 2.6, -74]
const ROUND = 9
/** Half as wide as it is. */
const HALF = 5.4
const way = (at: Corner) => new T.CatmullRomCurve3(([[0, 0, 6], [0, 0.4, -8], [1, 8, -44], [6, 30, -100], [26, 170, -420], [84, 620, -1150], [190, 1560, -2300]] as Corner[]).map(([x, y, z]) => new T.Vector3(at[0] + x, at[1] + y, at[2] + z)), false, 'centripetal')
/** What is left of it, along its way from 0 to 1. The first piece can be walked on, as far as it goes. */
const LEFT: [number, number][] = [[0, 0.034], [0.075, 0.16], [0.21, 0.43], [0.5, 0.71]]
/** Lays it out. Each of the colors breaks off somewhere else. */
function span(q: Solid, line: T.Curve<T.Vector3>, seed: number) {
  const roll = dice(seed)
  const at = (t: number, side: number, lift: number): Corner => { const [p, d] = [line.getPointAt(Math.min(1, Math.max(0, t))), line.getTangentAt(Math.min(1, Math.max(0, t)))]; const l = Math.hypot(d.x, d.z) || 1; return [p.x - (d.z / l) * side * HALF, p.y + lift, p.z + (d.x / l) * side * HALF] }
  for (const [n, [a, b]] of LEFT.entries()) {
    const long = b - a
    for (const [i, c] of BANDS.entries()) {
      // the dark that they lie on is left where the blue was, as a rib that holds the two halves together
      if (!c) { for (let t = a + long * 0.06; t < b; t += Math.max(0.004, long / 16)) q.triangles([at(t, 0.3, -0.12), at(t + 0.0012, 0.3, -0.12), at(t + 0.0012, 0.72, -0.12), at(t, 0.3, -0.12), at(t + 0.0012, 0.72, -0.12), at(t, 0.72, -0.12)], INK); continue }
      const [l, r] = [-1 + i / 3, -1 + (i + 1) / 3]
      const [from, to] = [a + (n ? long * 0.12 * roll() : 0), b - long * 0.16 * roll()]
      const steps = n ? 26 : 14
      const color = paint(c)
      for (let k = 0; k < steps; k++) {
        const [t, u] = [from + ((to - from) * k) / steps, from + ((to - from) * (k + 1)) / steps]
        const [p, o, m, w] = [at(t, l, 0), at(u, l, 0), at(u, r, 0), at(t, r, 0)]
        q.triangles([p, o, m, p, m, w], color)
        q.triangles([at(t, l, -0.3), at(u, l, -0.3), at(u, r, -0.3), at(t, l, -0.3), at(u, r, -0.3), at(t, r, -0.3)], color)
        if (i === 0) q.line(p, o)
        if (i === 5) q.line(w, m)
        if (i === 3) q.line(w, m)
        if (i === 5) q.line(p, o)
      }
      // a clean break, as glass has it
      q.line(at(from, l, 0), at(from + 0.0004, (l + r) / 2, 0), at(from, r, 0)); q.line(at(to, l, 0), at(to, r, 0))
    }
  }
}
function landing(s: Stage, name: string, seed: number, world: [sea: string, land: string]) {
  const [fx, top, fz] = FOOT
  const line = way(FOOT)
  s.put(thing((q) => {
    const cut = made('ashlar', '#c9c4b8', { size: 1, wear: 2 })
    for (let i = 0; i < 3; i++) q.prism(ring(26, ROUND + 3.4 - i * 1.7).map(([x, z]): Point => [x + fx, z + fz]), -3 + (i ? 3.8 + (i - 1) * 0.86 : 0), 0.86 * (i + 1), cut, cut)
    // two posts, of which neither burns
    for (const k of [-1, 1]) { const x = fx + k * (ROUND + 6); can(q, x, -1, fz - 2, 0.9, 1.6, INK, 10); can(q, x, 0, fz - 2, 0.34, 10, INK, 8, 0.24); box(q, x - 1.1, 10, fz - 3.1, 2.2, 2.6, 2.2, DEAD); q.add(new T.ConeGeometry(1.9, 1.2, 4).rotateY(Math.PI / 4).translate(x, 13.2, fz - 2), INK, 30) }
    span(q, line, seed)
  }), 0, 0)
  // the marker: a stone, and that world on top, small and round
  const [mx, mz] = [fx - ROUND - 14, fz + 9]
  s.put(thing((q) => {
    box(q, -3.4, -1, -0.9, 6.8, 4.4, 1.8, made('ashlar', '#d8d2c4', { size: 1, wear: 1 })); can(q, 0, 3.4, 0, 0.5, 0.7, STONE, 10)
    orb(q, 0, 5.8, 0, 1.9, paint(world[0]), 18)
    for (const [a, b, r] of [[0.5, 0.4, 0.8], [-0.7, -0.2, 0.9], [2.4, 0.3, 0.85], [3.6, -0.5, 0.7]]) orb(q, Math.sin(a) * Math.cos(b) * 1.42, 5.8 + Math.sin(b) * 1.42, Math.cos(a) * Math.cos(b) * 1.42, r, paint(world[1]), 12)
  }), mx, mz, 0.25, 3.4)
  letter(s.root, [{ text: name, high: 1.5, ink: '#2b2438', at: [mx + Math.sin(0.25) * 1.05, s.high(mx, mz) + 1.3, mz + Math.cos(0.25) * 1.05], turn: 0.25 }] satisfies Sign[])
  // one can go up, as far as it goes
  const deck = Array.from({ length: 60 }, (_, i) => line.getPointAt((LEFT[0][1] * 0.86 * i) / 59))
  s.decks.push((x, z) => {
    const off = Math.hypot(x - fx, z - fz)
    if (z < fz - ROUND * 0.6 && Math.abs(x - fx) < HALF + 4) { let [best, far] = [deck[0], Infinity]; for (const p of deck) { const d = Math.hypot(p.x - x, p.z - z); if (d < far) [best, far] = [p, d] } if (far < HALF) return [best.y] }
    return off < ROUND ? [2.58] : off < ROUND + 1.7 ? [1.72] : off < ROUND + 3.4 ? [0.86] : []
  })
  const end = deck.at(-1)!
  s.act(end.x, end.z + 4, 7, 'E: look over the edge', () => say(knows(story()) ? 'It goes on, up there, and then it doesn’t, and then it does. Five colors, and a gap you could fall through. Every step on it is only a step now' : 'It stops here. Something this wide does not usually stop'), end.y)
  return { top }
}

// ---------- the inn ----------
/** The room: from its left wall to its right, from the back to the front, where the door is, how high the floor is and the ceiling. */
const [X0, X1, Z0, Z1, DX, DOOR, FLOOR, HIGH] = [-48, -10, -80, -54, -29, 3.4, 0.5, 11.5]
const LAMP: Corner = [-17.6, 5.2, -55.6]
function house(s: Stage, now: Inn['now'], on: Site['on'], [walls, story_, tiles, leaf]: Inn['paint']) {
  const drift = lookOf(on)
  const buried = now !== 'open'
  const [body, wood] = [new Pile(), made('planks', '#9a6844', { size: 1.5, wear: 2, turn: 90 })]
  const plaster = made('plaster', walls, { size: 1.5, wear: now === 'open' ? 1 : 3 })
  const upper = made('plaster', story_, { size: 1.5, wear: 1 })
  const roof = made('tiles', tiles, { size: 2, wear: now === 'open' ? 1 : 3 })
  const [mx, mz] = [(X0 + X1) / 2, (Z0 + Z1) / 2]
  const holes: [number, number][] = [[-43, -37], [-21, -14.5]]
  body.put((q, f) => {
    q.prism(rect(X0 - 1, Z0 - 1, X1 - X0 + 2, Z1 - Z0 + 2), -3, FLOOR - 0.06, made('ashlar', '#b8b0a4', { size: 1.5, wear: 2 }))
    q.flat(rect(X0, Z0, X1 - X0, Z1 - Z0), () => FLOOR, wood)
    q.prism(rect(DX - 5, Z1, 10, 4), -2, FLOOR - 0.1, STONE)
    for (const [x, w] of [[X0, 1], [X1 - 1, 1]]) q.prism(rect(x, Z0, w, Z1 - Z0), 0, HIGH, plaster)
    q.prism(rect(X0, Z0, X1 - X0, 1), 0, HIGH, plaster)
    // the front, around the door and two windows
    const solid = (a: number, b: number, y0: number, y1: number) => q.prism(rect(a, Z1 - 1, b - a, 1), y0, y1, plaster)
    let at = X0
    for (const [a, b] of [holes[0], [DX - DOOR, DX + DOOR] as [number, number], holes[1]]) { solid(at, a, 0, HIGH); const door = a === DX - DOOR; if (!door) solid(a, b, 0, 4); solid(a, b, door ? 9 : 8.6, HIGH); at = b }
    solid(at, X1, 0, HIGH)
    for (const [a, b] of holes) { box(q, a - 0.4, 3.6, Z1 - 1.3, b - a + 0.8, 0.5, 1.9, BEAM); box(q, a - 0.4, 8.5, Z1 - 1.2, b - a + 0.8, 0.5, 1.6, BEAM); box(q, (a + b) / 2 - 0.15, 4, Z1 - 0.7, 0.3, 4.6, 0.4, BEAM); for (const x of [a - 0.4, b]) box(q, x, 4, Z1 - 1.2, 0.4, 4.6, 1.6, BEAM) }
    for (const x of [DX - DOOR - 0.6, DX + DOOR]) box(q, x, 0, Z1 - 1.3, 0.6, 9.2, 1.8, BEAM)
    box(q, DX - DOOR - 0.6, 9, Z1 - 1.3, DOOR * 2 + 1.2, 0.7, 1.8, BEAM)
    // the leaf of the door, which was never shut
    const [c, w] = [Math.cos(1.9), Math.sin(1.9)]
    q.prism([[DX - DOOR, Z1], [DX - DOOR + c * 6.4, Z1 + w * 6.4], [DX - DOOR + c * 6.4 - w * 0.4, Z1 + w * 6.4 + c * 0.4], [DX - DOOR - w * 0.4, Z1 + c * 0.4]], 0.4, 8.8, made('planks', leaf, { size: 1, wear: 2 }))
    // beams, a story on top that sticks out, and the roof
    for (let x = X0 + 4; x < X1; x += 7.6) box(q, x, HIGH - 0.9, Z0, 0.8, 0.9, Z1 - Z0 + 1.6, BEAM)
    q.prism(rect(X0 - 0.8, Z0 - 0.8, X1 - X0 + 1.6, Z1 - Z0 + 1.6 + 0.8), HIGH, HIGH + 7.4, upper)
    for (let x = X0 - 0.8; x <= X1 + 0.8; x += 6.6) box(q, x, HIGH, Z1 + 1.4, 0.7, 7.4, 0.5, BEAM)
    box(q, X0 - 1, HIGH - 0.1, Z1 + 1.4, X1 - X0 + 2, 0.7, 0.6, BEAM); box(q, X0 - 1, HIGH + 6.9, Z1 + 1.4, X1 - X0 + 2, 0.7, 0.6, BEAM)
    for (const x of [-42, -31.5, -21]) { box(q, x, HIGH + 2, Z1 + 1.5, 4.6, 4, 0.4, BEAM); box(q, x + 0.4, HIGH + 2.4, Z1 + 1.72, 3.8, 3.2, 0.3, now === 'out' ? DEAD : GOLD); f.line([x + 2.3, HIGH + 2.4, Z1 + 2.05], [x + 2.3, HIGH + 5.6, Z1 + 2.05]) }
    const [a, b, y, t] = [Z0 - 2.4, Z1 + 3.6, HIGH + 7.2, HIGH + 18]
    const mid = (a + b) / 2
    for (const [z, k] of [[a, 1], [b, 1]] as const) { q.triangles([[X0 - 2.4, y, z], [X1 + 2.4, y, z], [X1 + 2.4, t * k, mid], [X0 - 2.4, y, z], [X1 + 2.4, t, mid], [X0 - 2.4, t, mid]], roof); q.line([X0 - 2.4, y, z], [X1 + 2.4, y, z], [X1 + 2.4, t, mid], [X0 - 2.4, t, mid], [X0 - 2.4, y, z]) }
    for (const x of [X0 - 0.8, X1 + 0.8]) q.triangles([[x, y, a + 1.4], [x, y, b - 1.4], [x, t - 1, mid]], upper)
    box(q, X1 - 9, HIGH + 9, mid - 5, 3.6, 13, 3.6, made('brick', '#b0674a', { size: 1.5, wear: 2 })); box(q, X1 - 9.4, HIGH + 22, mid - 5.4, 4.4, 0.9, 4.4, BEAM)
    // the sign: a bowl, and no name. It never needed one
    bar(q, [X1 - 1, HIGH + 3, Z1 + 1.6], [X1 - 1, HIGH + 3, Z1 + 8.4], 0.36, INK); q.prism(rect(X1 - 1.2, Z1 + 3.6, 0.4, 4.4), HIGH - 2, HIGH + 2.3, CLOTH)
    for (const k of [-1, 1]) q.add(new T.SphereGeometry(1.4, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.16, 1, 1).translate(X1 - 1 + k * 0.24, HIGH + 0.6, Z1 + 5.8), BOWL, 50)
    // what the wind has brought, on the side it comes from
    if (buried) for (const [x, z, r, h] of [[X0 - 2, Z0 + 5, 11, 0.52], [X0 - 1, Z1 - 7, 9, 0.46], [X0 + 9, Z0 - 2, 11, 0.44], [-41, Z1 + 3, 6, 0.36]] as const) orb(q, x, -1.6, z, r, paint(drift.ground), 16, h)
  })
  body.put((q, f) => {
    // the counter, and shelves with bowls for everybody who has ever come
    box(q, X0 + 3, FLOOR, Z0 + 6, 15, 3.4, 2.4, made('planks', '#8a5a3a', { size: 1, wear: 2 })); box(q, X0 + 2.6, FLOOR + 3.4, Z0 + 5.6, 15.8, 0.4, 3.2, BARK)
    for (let y = 0; y < 3; y++) { box(q, X0 + 3, FLOOR + 3 + y * 2.2, Z0 + 1, 15, 0.3, 1.7, BEAM); for (let i = 0; i < 8; i++) can(q, X0 + 4 + i * 1.86, FLOOR + 3.3 + y * 2.2, Z0 + 1.9, 0.36, 0.6 + ((i + y) % 3) * 0.24, [BOWL, CLOTH, TIN][(i * 2 + y) % 3], 12, 0.72) }
    // the stove, with the pot
    box(q, X1 - 9.5, FLOOR, Z0 + 1.4, 7, 3.4, 5, INK); box(q, X1 - 9.8, FLOOR + 3.4, Z0 + 1.1, 7.6, 0.4, 5.6, TIN); box(q, X1 - 7.6, FLOOR + 1, Z0 + 6.4, 3.2, 1.6, 0.2, now === 'out' ? DEAD : paint('#ff9a3c'))
    can(q, X1 - 6, FLOOR + 3.8, Z0 + 3.9, 1.7, 2.3, paint('#5a6a78'), 20); can(q, X1 - 6, FLOOR + 6.1, Z0 + 3.9, 1.85, 0.16, paint('#46545f'), 20); can(q, X1 - 6, FLOOR + 6.14, Z0 + 3.9, 1.5, 0.14, now === 'out' ? paint('#c8dce4') : paint('#f2a83c'), 20)
    for (const k of [-1, 1]) bar(q, [X1 - 6 + k * 1.7, FLOOR + 5.4, Z0 + 3.9], [X1 - 6 + k * 2.3, FLOOR + 5.4, Z0 + 3.9], 0.3, INK)
    bar(q, [X1 - 5.4, FLOOR + 5.2, Z0 + 4.2], [X1 - 3.9, FLOOR + 8.4, Z0 + 4.8], 0.2, TIN)
    can(q, X1 - 6, FLOOR + 8.6, Z0 + 2, 0.7, 3, INK, 12)
    // one long table, since nobody eats alone here
    box(q, -43, FLOOR + 3, -66.4, 24, 0.5, 4.4, BARK); for (const x of [-41.6, -20.8]) for (const z of [-65.8, -63.2]) box(q, x, FLOOR, z, 0.7, 3, 0.7, BEAM)
    for (const z of [-69, -59.8]) { box(q, -42.4, FLOOR + 1.6, z, 22.8, 0.36, 1.7, BARK); for (const x of [-40.6, -22]) box(q, x, FLOOR, z + 0.3, 0.6, 1.6, 1.1, BEAM) }
    for (let i = 0; i < 6; i++) { const x = -41 + i * 3.9; can(q, x, FLOOR + 3.5, i % 2 ? -65.2 : -63.4, 0.44, 0.5, i % 3 ? BOWL : CLOTH, 14, 0.86); bar(q, [x + 1.1, FLOOR + 3.56, -64.8], [x + 1.1, FLOOR + 3.56, -63.6], 0.12, TIN) }
    if (now === 'out') { f.line([-38, HIGH - 1, Z0 + 1.2], [-44, HIGH - 5, Z0 + 1.2]); f.line([-47, HIGH - 1, Z0 + 1.2], [-41, HIGH - 5, Z0 + 1.2]) }
    // the lamp in the window
    can(q, LAMP[0], 4.05, LAMP[2], 0.62, 0.3, GOLD, 14); can(q, LAMP[0], 4.35, LAMP[2], 0.3, 0.5, GOLD, 12, 0.5); can(q, LAMP[0], 6.5, LAMP[2], 0.44, 0.3, GOLD, 12, 0.2)
  })
  body.build(s.root)
  const w = (x: number, z: number, a: number, b: number, high = HIGH + 18, low = 0) => s.wall(x, z, a, b, high, 0, low)
  w(X0 + 0.5, mz, 1, Z1 - Z0); w(X1 - 0.5, mz, 1, Z1 - Z0); w(mx, Z0 + 0.5, X1 - X0, 1)
  w((X0 + DX - DOOR) / 2, Z1 - 0.5, DX - DOOR - X0, 1); w((X1 + DX + DOOR) / 2, Z1 - 0.5, X1 - DX - DOOR, 1); w(DX, Z1 - 0.5, DOOR * 2, 1, HIGH + 18, 9)
  w(X0 + 10.5, Z0 + 7.2, 15.4, 2.6, 4); w(X1 - 6, Z0 + 3.9, 7.6, 5.4, 5); w(-31, -64.2, 24, 4.4, 3.6)
  const inside = (x: number, z: number) => x > X0 && x < X1 && z > Z0 && z < Z1 + 0.4
  s.decks.push((x, z) => (inside(x, z) ? [FLOOR, HIGH] : Math.abs(x - DX) < 5 && z >= Z1 && z < Z1 + 4 ? [FLOOR - 0.1] : []))
  // it can be seen from the bridge, and that is what it is for
  const flame = new T.Group()
  const ball = (r: number, c: string, o = 1) => { const m = new T.Mesh(new T.SphereGeometry(r, 18, 12), still(new T.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1 }))); m.position.set(...LAMP); m.position.y += 0.5; m.scale.y = 1.25; flame.add(m) }
  ball(0.6, '#fff0b8'); ball(1.5, '#ffd060', 0.3); ball(2.9, '#ffc040', 0.14)
  for (const x of [-42, -31.5, -21]) { const m = new T.Mesh(new T.PlaneGeometry(1.7, 3), still(new T.MeshBasicMaterial({ color: '#ffd98a' }))); for (const k of [0.4, 2.5]) { const o = m.clone(); o.position.set(x + k + 0.85, HIGH + 4, Z1 + 2.04); flame.add(o) } }
  const light = new T.PointLight('#ffcf8a', Math.PI * 1.5, 60, 0.4)
  light.position.set(-26, 9, -63)
  flame.add(light)
  flame.visible = now !== 'out'
  s.root.add(flame)
  if (now !== 'out') {
    const puffs = Array.from({ length: 4 }, () => new T.Mesh(new T.SphereGeometry(0.7, 10, 8), still(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false }))))
    s.root.add(...puffs)
    s.turns.push((_, time) => puffs.forEach((p, i) => { const k = (time * 0.24 + i / 4) % 1; p.position.set(X1 - 6 + Math.sin(k * 5 + i) * 0.5, FLOOR + 6.4 + k * 3.6, Z0 + 3.9); p.scale.setScalar(0.4 + k); (p.material as T.MeshBasicMaterial).opacity = 0.42 * (1 - k) }))
  }
  return { flame }
}

export const inn = (site: Site): Maker => function* (s, around) {
  if (site.on === 'trappiste') yield* twilight(s)
  const it = innAt(site.id)!
  const seed = [...site.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 11) % 9973
  const look = lookOf(site.on)
  landing(s, it.marker, seed, [look.ground, look.light])
  const now = stateOf(it, story().lore)
  // the one on Mars is as old as before, whoever is in
  const { flame } = house(s, it.now === 'waits' ? 'waits' : now, site.on, it.paint)
  const { sound } = around
  if (it.id === 'oldmars') porch(s, sound)
  if (now === 'out') {
    let lit = false
    s.act(LAMP[0], LAMP[2] - 2.4, 5, () => (lit ? 'It is on' : 'E: set a light in the window'), () => {
      if (lit) return
      lit = flame.visible = true
      sound.tock(2)
      deed({ do: 'learn', what: `lamp/${it.id}` })
      say('There is still oil in it. Now it can be seen from very far away. Somebody is home, it says')
    }, FLOOR)
    s.act(X1 - 6, Z0 + 8.6, 4.6, 'E: look into the pot', () => say('It was soup. The spoon still stands in it, by itself'), FLOOR)
    return
  }
  const host = now === 'open' ? it.host : null
  // most of them stand behind the counter. On Mars somebody has never left the pot
  const [hx, hz, turn] = it.id === 'oldmars' ? [X1 - 12.2, Z0 + 4.6, -Math.PI / 2] : [X0 + 11, Z0 + 4.2, Math.PI]
  const who = host && s.someone(host.name, host.shape as Form, host.skin, host.wear, hx, hz, 0, host.lines, turn)
  // whoever is too short for the counter stands on something
  const step = who ? Math.max(0, 7.2 - who.alien.high) : 0
  if (step) s.put(thing((q) => box(q, -2.4, 0, -1.3, 4.8, step, 2.6, made('planks', '#a87848', { size: 1, wear: 1 }))), hx, hz, turn, 0, FLOOR)
  if (who) { who.alien.root.position.y = FLOOR + step; s.act(hx, hz + 6.2 - (turn < 0 ? 2.2 : 0), turn < 0 ? 3.2 : 4.4, `E: talk to ${host.name}`, () => { who.said = (who.said + 1) % who.lines.length; who.talk = 2.4; sound.mumble(false); say(`${host.name}: “${who.lines[who.said]}”`) }, FLOOR) }
  s.act(X1 - 6, Z0 + 8.6, 4.6, 'E: have a bowl of soup', () => {
    sound.munch()
    if (who) who.talk = 2
    deed({ do: 'learn', what: `soup/${it.id}` })
    say(who && it.id === 'oldmars' ? 'It is hot, and somebody watches until the bowl is empty. Then it is full again' : it.soup)
  }, FLOOR)
}

/** From here everybody used to look at us: a bench, and one telescope for all of them. */
function porch(s: Stage, sound: Around['sound']) {
  const [x, z] = [-4, -44]
  s.put(thing((q) => {
    const plank = made('planks', '#b9824c', { size: 1, wear: 2, turn: 90 })
    for (const d of [-1, 0.1]) box(q, -4.4, 1.7, d, 8.8, 0.34, 0.95, plank)
    for (const y of [2.6, 3.7]) box(q, -4.4, y, 1.5, 8.8, 0.8, 0.3, plank)
    for (const k of [-3.7, 3]) { box(q, k, -0.6, -0.9, 0.7, 2.3, 2, BEAM); box(q, k, 1.7, 1.2, 0.7, 2.9, 0.36, BEAM) }
  }), x, z, 0, 4.4)
  const token = s.put(thing((q) => can(q, 1.7, 0, 0.3, 0.5, 0.1, GOLD, 18)), x, z)
  token.visible = !story().lore[TOKEN]
  s.act(x, z - 3, 6, () => (story().lore[TOKEN] ? 'E: sit for a moment' : 'E: look under the bench'), () => {
    if (story().lore[TOKEN]) return say('Somebody has worn two hollows into this bench, side by side')
    sound.tock(1)
    deed({ do: 'learn', what: TOKEN })
    token.visible = false
    say(knows(story()) ? 'A round piece of metal, held by a lot of hands. On one side is a bowl, and on the other a number that you have seen before. You keep it' : 'A round piece of metal with a bowl on it. No robot has made that. You keep it')
  })
  s.put(thing((q) => {
    for (const [a, b] of [[-1.7, 1.1], [1.7, 1.1], [0, -1.8]]) bar(q, [0, 5, 0], [a, -0.4, b], 0.34, BEAM)
    orb(q, 0, 5.2, 0, 0.6, INK, 10); bar(q, [0.1, 4.5, 2.4], [-0.3, 6.3, -2.2], 1.2, BOWL); bar(q, [-0.28, 6.2, -2], [-0.5, 7.1, -4.4], 1.6, GOLD); bar(q, [0.16, 4.2, 3.2], [0.1, 4.5, 2.3], 0.8, GOLD)
  }), x + 9, z - 2, 0, 1.8)
  s.act(x + 9, z + 2, 4.6, 'E: look through the telescope', () => say(pick(['A small blue star, and then all at once it isn’t small. There is a cloud over the ocean, and somebody has left a light on', 'That is home. It looks as if nothing had ever happened on it', 'It is set to exactly one spot, and has been for a very long time. Somebody was fond of us', 'There is weather on it. You had left the window open'])))
}

// ---------- scraps ----------
/** One color of it, broken off and stuck in the ground, as large as a barn door. */
export function piece(band: number, high: number) {
  return thing((q) => {
    const [c, bright] = [paint(BANDS[band]!), paint(BANDS[band]!).lerp(paint('#ffffff'), 0.4)]
    const w = 5.2
    const edge: Point[] = [[-w, -5], [w, -5], [w * 0.96, high * 0.62], [w * 0.3, high * 0.8], [w * 0.1, high], [-w * 0.5, high * 0.86], [-w, high * 0.94]]
    const lean = (z: number) => edge.map(([x, y]): Corner => [x, y, z - y * 0.16])
    const [a, b] = [lean(0.55), lean(-0.55)]
    for (let i = 1; i < edge.length - 1; i++) { q.triangles([a[0], a[i], a[i + 1]], c); q.triangles([b[0], b[i + 1], b[i]], c) }
    // what makes it glass: the light runs across it in two streaks
    for (const [x0, w0] of [[-3.6, 1.5], [-1.4, 0.6]]) for (const [z, k] of [[0.6, 1], [-0.6, -1]]) { const at = (x: number, y: number): Corner => [x, y, z - y * 0.16]; const [p, o, m, n] = [at(x0, high * 0.12), at(x0 + w0, high * 0.12), at(x0 + w0 + 2.6, high * 0.6), at(x0 + 2.6, high * 0.6)]; q.triangles(k > 0 ? [p, o, m, p, m, n] : [p, m, o, p, n, m], bright) }
    a.forEach((p, i) => { const n = (i + 1) % a.length; q.triangles([p, b[i], b[n], p, b[n], a[n]], paint(BANDS[band]!).multiplyScalar(0.72)); q.line(p, a[n]); q.line(b[i], b[n]); q.line(p, b[i]) })
    // what has come off it
    for (const [x, z, r] of [[-7, 2.4, 0.9], [6.6, 3.2, 1.2], [3.4, 5.4, 0.7]]) q.add(new T.TetrahedronGeometry(r).translate(x, r * 0.4, z), paint(BANDS[band]!), 10)
  })
}
/** A piece of the bridge where nobody has put a mark on the map, if one came down there. */
export function startScrap(root: T.Object3D, site: Site, land: Land) {
  const at = scrapAt(site.on, Math.round(site.lat * 10) * 3607 + Math.round(site.lon * 10))
  if (!at) return null
  const o = piece(at.band, at.high)
  o.position.set(at.x, land.height(at.x, at.z), at.z)
  o.rotation.y = at.turn
  o.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true })
  root.add(o)
  return { o, kind: 'scrap', x: at.x, z: at.z, r: 5, say: `${NAMES[at.band]} glass, as large as a barn door, and warm on one side. It came down a long time ago, and from very high up` }
}
