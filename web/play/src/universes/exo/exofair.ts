/**
 * Endless August, on Exo: half past seven, on the last day of summer, and it stays that. A fair on boards, a beach, and a pier that goes out
 * over the edge of everything. There is nothing under it. People fish there, and some of them catch something.
 */
import * as T from 'three'
import { turned } from '@/rules/home/house'
import { dice } from '@/rules/base/rough'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar } from '@/scene/space/surface'
import { type Around, buy, pick, type Stage } from '@/game/places/towns'
import { can, hoop, house, type Look, orb } from '@/scene/kit/exoparts'
import { dress, glow, LINE } from '@/scene/kit/hours'
import { box, type Draw, loop, paint, Pile, poly, posed, say, sheet, type Sign, type Troupe } from '@/scene/kit/kit'
import type { Steps } from '@/engine/render/warm'

export const PIER = { z: -96, half: 15, from: 404, to: 660, y: 6 }
const WHEEL = { x: 336, z: -196, high: 66, r: 56, many: 14 }
const [WHITE, RED, TEAL, GOLD, WOOD] = ['#fff3dc', '#e0523f', '#3aa8a0', '#ffc23a', '#c98a5a'].map(paint)
const stripes = (q: Solid, n: number, make: (a: number, b: number) => Corner[], a: T.Color, b: T.Color) => { for (let i = 0; i < n; i++) poly(q, make(i / n, (i + 1) / n), i % 2 ? b : a, false) }
/** A tent with a point, over anything. */
const tent = (q: Solid, r: number, low: number, high: number, a: T.Color, b: T.Color, n = 14) => {
  const at = (i: number, y: number): Corner => { const t = (i / n) * Math.PI * 2; return [Math.cos(t) * r, y, Math.sin(t) * r] }
  for (let i = 0; i < n; i++) { const c = i % 2 ? a : b; q.triangles([at(i, low), at(i + 1, low), [0, high, 0]], c); q.triangles([at(i, low), at(i + 1, low), at(i + 1, low - 1.5), at(i, low), at(i + 1, low - 1.5), at(i, low - 1.5)], c); q.line(at(i, low), at(i + 1, low)); if (i % 2) q.line(at(i, low), [0, high, 0]) }
}
const stall = (a: T.Color, goods: (q: Solid) => void): Draw => (q, f) => {
  box(q, -7, 0, -3, 14, 3.5, 3, a); box(q, -7.3, 3.5, -3.3, 14.6, 0.35, 3.8, WHITE)
  for (let i = 0; i < 7; i++) f.line([-6.6 + i * 2.1, 0.2, 0.05], [-6.6 + i * 2.1, 3.3, 0.05])
  for (const x of [-6.8, 6.8]) for (const z of [-9, -0.4]) bar(q, [x, 0, z], [x, 10.4, z], 0.4, WHITE)
  box(q, -7, 0, -9.4, 14, 10, 0.5, WOOD)
  for (const [z, y] of [[2.4, 10], [-10.4, 10.4]]) stripes(q, 10, (u, v) => [[-8 + u * 16, 12.6, -5], [-8 + v * 16, 12.6, -5], [-8 + v * 16, y, z], [-8 + u * 16, y, z]], a, WHITE)
  stripes(q, 10, (u, v) => [[-8 + u * 16, 10, 2.4], [-8 + v * 16, 10, 2.4], [-8 + v * 16, 9.2, 2.4], [-8 + (u + v) * 8, 8.8, 2.4], [-8 + u * 16, 9.2, 2.4]], a, WHITE)
  q.line([-8, 10, 2.4], [8, 10, 2.4]); q.line([-8, 12.6, -5], [8, 12.6, -5])
  for (let i = 0; i < 9; i++) orb(q, -7.2 + i * 1.8, 8.6, 2.5, 0.3, glow('#fff0c0'), 7)
  goods(q)
}
const TINTS = ['#e8637a', '#3aa8a0', '#ffc23a', '#4f8fd0', '#f08a4a', '#8f7be0']
const hut = (c: string): Draw => (q, f) => { const a = paint(c); box(q, -4, 0.8, -8, 8, 8, 8, made('planks', c, { size: 2 })); for (const k of [-1, 1]) poly(q, [[0, 13, 0.8], [0, 13, -8.8], [k * 5, 8, -8.8], [k * 5, 8, 0.8]], WHITE); poly(q, [[-4, 8.8, 0.02], [4, 8.8, 0.02], [0, 12.6, 0.02]], a); sheet(q, -1.8, 1, 0.1, 3.6, 6.6, WHITE); f.line([0, 1, 0.14], [0, 7.6, 0.14]); hoop(q, 0, 10, 0.2, 0.8, '#fff0c0', 0.2, 0, 1, 12); for (const x of [-3.6, 3.6]) for (const z of [-7.6, -0.4]) bar(q, [x, 0, z], [x, 0.8, z], 0.5, WOOD); box(q, -2, 0, 0, 4, 0.5, 2, WOOD) }
/** Off to the side of everything there are more pieces of it, that came loose. what: a lighthouse, palms, or palms and a house. */
const island = (r: number, seed: number, what: number): Draw => (q) => {
  const roll = dice(seed)
  const [rock, deep, sand, green, pale] = ['#a8705f', '#8f5a54', '#f0cf94', '#7a9a4f', '#93b35c'].map(paint)
  const rows = [[0, 1], [-r * 0.22, 0.94], [-r * 0.6, 0.6], [-r * 1.05, 0.26], [-r * 1.4, 0.02]]
  const n = 11
  const edge = Array.from({ length: n }, () => 0.82 + roll() * 0.34)
  const at = (i: number, j: number): Corner => { const a = ((i % n) / n) * Math.PI * 2; const k = rows[j][1] * edge[i % n] * r; return [Math.cos(a) * k, rows[j][0], Math.sin(a) * k] }
  poly(q, Array.from({ length: n }, (_, i) => at(i, 0)), sand)
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { q.triangles([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1)], (i + j) % 3 ? rock : deep); if ((i + j) % 2) q.line(at(i, j), at(i, j + 1)); q.line(at(i, j + 1), at(i + 1, j + 1)) }
  if (what === 0) {
    for (let k = 0; k < 6; k++) q.add(new T.CylinderGeometry(r * (0.15 - k * 0.008), r * (0.158 - k * 0.008), r * 0.26, 16).translate(0, r * (0.13 + k * 0.26), 0), k % 2 ? RED : WHITE, 40)
    can(q, 0, r * 1.56, 0, r * 0.18, r * 0.05, paint('#4a4668'), 16); can(q, 0, r * 1.61, 0, r * 0.1, r * 0.2, glow('#fff0b0'), 12); q.add(new T.ConeGeometry(r * 0.15, r * 0.18, 16).translate(0, r * 1.9, 0), RED, 40)
    return
  }
  for (let k = 0; k < 4; k++) {
    const [x, z, h, lean] = [(roll() - 0.5) * r, (roll() - 0.5) * r, r * (0.6 + roll() * 0.4), (roll() - 0.5) * r * 0.4]
    for (let i = 0; i < 4; i++) bar(q, [x + lean * (i / 4) ** 2, (h * i) / 4, z], [x + lean * ((i + 1) / 4) ** 2, (h * (i + 1)) / 4, z], r * 0.05, WOOD)
    for (let i = 0; i < 7; i++) { const [a, b] = turned(0, 0, i * 51, [0, r * 0.4]); const p: Corner = [x + lean, h, z]; const tip: Corner = [p[0] + a, h - r * 0.12, z + b]; q.triangles([p, [p[0] + a * 0.5 - b * 0.16, h + r * 0.1, z + b * 0.5 + a * 0.16], tip, p, tip, [p[0] + a * 0.5 + b * 0.16, h + r * 0.06, z + b * 0.5 - a * 0.16]], i % 2 ? green : pale) }
  }
  if (what === 2) box(q, -r * 0.3, 0, -r * 0.1, r * 0.4, r * 0.3, r * 0.3, WHITE)
}
const palm = (seed: number): Draw => (q, f) => {
  const r = dice(seed)
  const h = 15 + r() * 5
  const [g1, g2] = ['#4f9a5a', '#7ab84f'].map(paint)
  can(q, 0, 0, 0, 3, 2, paint(TINTS[seed % 6]), 10, 3.3); can(q, 0, 2, 0, 2.9, 0.1, paint('#8a5f48'), 10)
  const lean = (r() - 0.5) * 5
  for (let i = 0; i < 6; i++) bar(q, [lean * (i / 6) ** 2, 2 + (h * i) / 6, 0], [lean * ((i + 1) / 6) ** 2, 2 + (h * (i + 1)) / 6, 0], 0.95 - i * 0.06, i % 2 ? WOOD : paint('#b87a4c'))
  for (let i = 0; i < 9; i++) {
    const [a, b] = turned(0, 0, i * 40 + r() * 12, [0, 1])
    const leaf = (o: number, y: number, side: number): Corner => [lean + a * o - b * side, h + 2 + y, b * o + a * side]
    const [top, m, tip] = [leaf(0, 0, 0), leaf(4.4, 1.6, 0), leaf(8.6, -2.6, 0)]
    for (const k of [-1, 1]) q.triangles([top, leaf(4.4, 0.9, k * 1.3), m, m, leaf(4.4, 0.9, k * 1.3), tip], (i + k) % 2 ? g1 : g2)
    f.line(top, m, tip)
  }
  for (let i = 0; i < 3; i++) orb(q, lean + Math.cos(i * 2.1) * 0.9, h + 1.2, Math.sin(i * 2.1) * 0.9, 0.6, paint('#8a5a34'), 7)
}
const boat = (c: string): Draw => (q) => {
  const a = paint(c)
  for (const k of [-1, 1]) poly(q, [[0, 2.6, -8], [k * 3, 2.2, -2], [k * 3, 2.2, 6], [k * 2, 0, 5], [k * 2, 0, -2], [0, 0, -6]], a)
  poly(q, [[-3, 2.2, 6], [3, 2.2, 6], [2, 0, 5], [-2, 0, 5]], a); poly(q, [[0, 2, -7], [3, 1.8, -2], [3, 1.8, 6], [-3, 1.8, 6], [-3, 1.8, -2]], WOOD)
  bar(q, [0, 1.8, -1], [0, 19, -1], 0.34, WOOD); poly(q, [[0, 18.4, -0.8], [0, 4, -0.8], [0.8, 4, 7.4]], WHITE); poly(q, [[0, 16.6, -1.2], [0, 4, -1.4], [0.4, 3.4, -7.4]], a)
}
const CATCH = ['A boot. It is still warm', 'The sun, a small one. You put it back', 'A letter in a bottle: “Wrong ocean. Please don’t reply”', 'Last week. It wriggles', 'An umbrella, open. It pulls the other way', 'A fish that has never heard of water. You explain, and let it go', 'A smaller pier. Somebody on it waves', 'Nothing. A big one, too', 'Your other sock']

export function* august(s: Stage, { sound, eyes, to }: Around, p: Pile, signs: Sign[], live: Troupe): Steps {
  const roll = dice(31)
  const at = (draw: Draw, x: number, z: number, turn = 0, y = 0, k = 1) => p.put(draw, x, y, z, turn, k)
  // boards to walk on, sand, and the place where it stops
  at((q, f) => {
    q.flat([[254, 260], [366, 260], [366, -330], [254, -330]], () => 0.12, made('planks', '#dcaa78', { size: 2, wear: 1 })); q.flat([[366, 420], [LINE.edge, 420], [LINE.edge, -520], [366, -520]], () => 0.09, paint('#f2d59c'))
    for (let i = 0; i < 90; i++) { const [x, z, l] = [372 + roll() * 72, -300 + roll() * 420, 3 + roll() * 7]; f.line(...Array.from({ length: 6 }, (_, k): Corner => [x + Math.sin(k * 0.7 + i) * 0.5, 0.12, z + (k * l) / 5])) }
    // the last wave there was is still coming in
    q.flat([...Array.from({ length: 80 }, (_, i): [number, number] => [LINE.edge - 7 + Math.sin(i * 1.1) * 2.4 + Math.sin(i * 0.37) * 3, 420 - (i * 940) / 79]), [LINE.edge + 1, -520], [LINE.edge + 1, 420]], () => 0.16, paint('#fff6e0'))
    box(q, 365, 0, -330, 1.6, 0.9, 590, WOOD)
  }, 0, 0)
  pier(at)
  const long = PIER.to - PIER.from
  s.floors.push({ x: PIER.from - 12, z: PIER.z, w: PIER.half * 2, d: 24, turn: -90, y: PIER.y / 2, slope: PIER.y / 24 })
  s.decks.push((x, z) => { const [u, v] = [x - PIER.to, Math.abs(z - PIER.z)]; return Math.abs(u - 2) < 11.5 && v < 11.5 ? [PIER.y + 0.8] : (x >= PIER.from - 0.1 && u < 0 && v < PIER.half) || (Math.abs(u) < 24 && v < 34) ? [PIER.y] : [] })
  for (const k of [-1, 1]) s.wall(PIER.from - 11, PIER.z + k * (PIER.half + 0.4), 22, 0.8, PIER.y + 3.4)
  for (const k of [-1, 1]) { s.wall(PIER.from + (long - 24) / 2, PIER.z + k * (PIER.half + 0.4), long - 24, 1.4, PIER.y + 30); s.wall(PIER.to - 24.6, PIER.z + k * (PIER.half + 9.6), 1.4, 19, PIER.y + 30); s.wall(PIER.to, PIER.z + k * 34.6, 49, 1.4, PIER.y + 30) }
  s.wall(PIER.to + 24.6, PIER.z, 1.4, 70, PIER.y + 30); s.wall(PIER.to + 2, PIER.z, 5, 5, PIER.y + 6)
  yield
  // nobody walks off the end of the world. They have asked people not to
  for (const [a, b] of [[420, PIER.z + PIER.half], [PIER.z - PIER.half, -520]]) s.wall(LINE.edge + 1, (a + b) / 2, 3, Math.abs(a - b), 60)
  at((q) => { for (let z = 120; z > -330; z -= 15) { if (Math.abs(z - PIER.z) < PIER.half + 4) continue; bar(q, [LINE.edge - 1.4, 0, z], [LINE.edge - 1.4, 3.4, z], 0.6, WOOD); if (Math.abs(z - 15 - PIER.z) > PIER.half + 4) q.line(...Array.from({ length: 7 }, (_, i): Corner => [LINE.edge - 1.4, 3 - Math.sin((i / 6) * Math.PI) * 1.1, z - (15 * i) / 6])) } }, 0, 0)
  for (const [z, who] of [[-48, 'LIFEGUARD'], [-170, 'DOGS']] as const) signs.push({ text: `END OF EVERYTHING. NO ${who}`, high: 1.6, ink: '#e0523f', under: '#fff3dc', at: [LINE.edge - 2.2, 5.4, z], turn: -Math.PI / 2 })
  yield
  // the gate to it, over the end of First Street
  at((q) => {
    for (const z of [-116.5, -75.5]) { can(q, 262, 0, z, 1.8, 30, WHITE, 12); for (let i = 0; i < 5; i++) q.add(new T.TorusGeometry(1.95, 0.4, 6, 14).rotateX(Math.PI / 2 + 0.25).translate(262, 3 + i * 6, z), RED, 60); orb(q, 262, 31.6, z, 2.4, GOLD) }
    const arc = (r: number, y: number) => Array.from({ length: 21 }, (_, i): Corner => [262, y + Math.sin((i / 20) * Math.PI) * r, -116.5 + (41 * i) / 20])
    const [a, b] = [arc(7, 25), arc(9, 33)]
    for (let i = 0; i < 20; i++) { poly(q, [a[i], a[i + 1], b[i + 1], b[i]], TEAL, false); orb(q, 261, b[i][1], b[i][2], 0.55, glow('#fff0c0'), 7) }
    q.line(...a); q.line(...b)
  }, 0, 0)
  for (const z of [-116.5, -75.5]) s.wall(262, z, 3.6, 3.6, 30)
  signs.push({ text: 'ENDLESS AUGUST', high: 5.4, ink: '#fff3dc', at: [260.7, 35.4, -96], turn: -Math.PI / 2, most: 34 }, { text: 'Please don’t ask when it closes', high: 1.4, ink: '#fff3dc', hand: true, at: [260.7, 30.2, -96], turn: -Math.PI / 2, most: 30 })
  yield
  // stalls down both sides of the boards
  const goods: [title: string, color: string, draw: (q: Solid) => void, what: string, cost: number, lines: string[], who: string][] = [
    ['ICE, SOME CREAM', '#2f8a84', (q) => { for (let i = 0; i < 6; i++) { q.add(new T.ConeGeometry(0.5, 1.5, 9).rotateX(Math.PI).translate(-5 + i * 2, 4.7, -1.4), WOOD, 40); orb(q, -5 + i * 2, 5.7, -1.4, 0.64, paint(['#ff9ab8', '#fff3dc', '#9ae0c0'][i % 3])) } }, 'an ice cream', 3, ['It doesn’t melt. It just gets sad', 'It tastes of the last day of school'], 'Tully'],
    ['THROW IT AT THEM', '#c0432f', (q) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) can(q, -2.6 + i * 1.3 + j * 0.65, 4 + j * 1.5, -7.6, 0.56, 1.4, j % 2 ? GOLD : WHITE, 10); for (let i = 0; i < 6; i++) { orb(q, -6 + i * 2.4, 8.4, -8, 0.8, paint(TINTS[i]), 9); for (const k of [-0.4, 0.4]) orb(q, -6 + i * 2.4 + k, 9, -8, 0.3, paint(TINTS[i]), 7) } }, 'three balls', 2, ['All of them fall down but one. It looks you in the eye', 'You hit the owner. You win the owner a bear', 'They were painted on'], 'Bo'],
    ['WEATHER, FRIED', '#d99a1f', (q) => { for (let i = 0; i < 5; i++) { box(q, -5.6 + i * 2.4, 3.9, -2.2, 1.6, 1, 1.2, RED); for (let k = 0; k < 5; k++) bar(q, [-5.4 + i * 2.4 + k * 0.3, 4.6, -1.6], [-5.4 + i * 2.4 + k * 0.33, 5.8 + (k % 2) * 0.4, -1.6], 0.16, GOLD) } }, 'some weather', 4, ['A light breeze, with salt', 'Mostly sunny, soft in the middle'], 'Nan Froth'],
    ['GUESS YOUR WEIGHT', '#6a58c0', (q) => { can(q, 0, 3.9, -1.6, 1.4, 0.5, GOLD, 14); q.add(new T.CylinderGeometry(2, 2, 0.6, 20).rotateX(Math.PI / 2).translate(0, 6.8, -2), WHITE, 40); bar(q, [0, 6.8, -1.6], [1.2, 7.8, -1.6], 0.2, RED) }, 'an opinion', 1, ['“Eleven regrets and a sandwich.” That is exactly right', '“You carry somebody else’s,” they say, and give you your dollar’s worth'], 'Old Ounce'],
  ]
  goods.forEach(([title, c, draw, what, cost, lines, who], i) => {
    const [x, z, k] = [i % 2 ? 354 : 274, [-20, -34, 14, 4][i], i % 2 ? -1 : 1]
    const turn = (k * Math.PI) / 2
    at(stall(paint(c), draw), x, z, turn)
    s.wall(x - k * 1.5, z, 3.8, 14.6, 4); s.wall(x - k * 9.2, z, 0.8, 14, 11)
    signs.push({ text: title, high: 1.9, ink: '#fff3dc', under: c, at: [x - k * 1.4, 13.9, z], turn, most: 15 })
    s.someone(who, (['bowl', 'block', 'blob', 'stilt'] as const)[i], ['#ffd05c', '#8fd66a', '#ff9a6a', '#7ac8ff'][i], '#fff3dc', x - k * 5, z, 0, [['It has been the last day for a while. Business is good', 'Tomorrow? We don’t do that here'][i % 2], 'The beach is that way. The rest isn’t any way'], turn + Math.PI)
    s.act(x + k * 4, z, 6.5, `E: buy ${what} for $${cost}`, buy(cost, () => { sound.munch(); say(pick(lines)) }))
  })
  ride(s, { sound, eyes, to }, at, signs, live)
  yield
  // a merry-go-round of animals that could not agree on a direction
  const merry = new T.Group()
  new Pile().put((q) => {
    can(q, 0, 0.6, 0, 17, 0.8, made('planks', '#e8b88a', { size: 2 }), 24); can(q, 0, 1.4, 0, 4.4, 12, WHITE, 14)
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; q.add(new T.CircleGeometry(1.3, 14).rotateY(a).translate(Math.sin(a) * 4.5, 8, Math.cos(a) * 4.5), glow('#ffe2a0'), 90) }
    for (let i = 0; i < 12; i++) {
      const [x, z] = turned(0, 0, i * 30, [0, i % 2 ? 14 : 9.6])
      const [y, c, t] = [4 + (i % 3) * 0.9, paint(TINTS[i % 6]), (i * Math.PI) / 6]
      const m = (u: number, v: number, w: number): Corner => [x + Math.cos(t) * u - Math.sin(t) * w, y + v, z + Math.sin(t) * u + Math.cos(t) * w]
      bar(q, [x, 1.4, z], [x, 13.6, z], 0.3, GOLD); q.add(new T.SphereGeometry(1, 10, 7).scale(2, 1.1, 1).rotateY(-t).translate(x, y, z), c, 60); bar(q, m(1.4, 0.4, 0), m(2.4, 2.2, 0), 0.8, c); orb(q, ...m(2.7, 2.6, 0), 0.7, c, 8)
      for (const u of [-1.2, 1.2]) for (const w of [-0.5, 0.5]) bar(q, m(u, -0.6, w), m(u + 0.6, -2.4, w), 0.34, c)
      if (i % 3 === 0) for (const w of [-0.4, 0.4]) bar(q, m(2.7, 3.1, w), m(2.4, 4.6, w * 2), 0.24, WHITE)
      q.add(new T.TorusGeometry(1.06, 0.18, 5, 12).rotateY(-t + Math.PI / 2).translate(x, y, z), GOLD, 60)
    }
    tent(q, 18.6, 14.4, 23, TEAL, WHITE, 18); orb(q, 0, 23.6, 0, 1.3, GOLD)
    for (let i = 0; i < 18; i++) { const [x, z] = turned(0, 0, i * 20, [0, 18.7]); orb(q, x, 12.7, z, 0.45, glow('#fff0c0'), 7) }
  }).build(merry, { dress })
  merry.position.set(318, 0, 50); s.root.add(merry)
  s.turns.push((dt) => void (merry.rotation.y -= dt * 0.35))
  s.pushes.push((x, z, y, wide) => { const [a, b] = [x - 318, z - 50]; const d = Math.hypot(a, b); return y < 14 && d < 18 + wide ? [318 + (a / (d || 1)) * (18 + wide), 50 + (b / (d || 1)) * (18 + wide)] : [x, z] })
  yield
  // what one walks past on the boards: lamps with flags in between, palms in tubs, benches, and chairs for whoever only came to look
  const pole: Draw = (q) => { can(q, 0, 0, 0, 1.1, 1.4, TEAL, 10); for (let i = 0; i < 8; i++) can(q, 0, 1.4 + i * 2.3, 0, 0.36, 2.3, i % 2 ? RED : WHITE, 8); orb(q, 0, 20.6, 0, 1.3, glow('#fff0c0'), 10); can(q, 0, 19.2, 0, 0.8, 0.5, GOLD, 10) }
  const flags = (a: Corner, b: Corner): Draw => (q) => { const n = 13; const on = (u: number): Corner => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 3.4, a[2] + (b[2] - a[2]) * u]; q.line(...Array.from({ length: n + 1 }, (_, i) => on(i / n))); for (let i = 0; i < n; i++) { const [u, v] = [on((i + 0.12) / n), on((i + 0.88) / n)]; q.triangles([u, v, [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - 1.9, (u[2] + v[2]) / 2]], paint(TINTS[i % 6])) } }
  const chair = (c: string): Draw => (q) => { for (const x of [-1.1, 1.1]) { bar(q, [x, 0, 1.6], [x, 3.6, -1.6], 0.16, WOOD); bar(q, [x, 0, -1.4], [x, 2, 1.4], 0.16, WOOD) } for (let i = 0; i < 4; i++) { const [a, b] = [-1 + i * 0.5, -0.5 + i * 0.5]; poly(q, [[a, 1.9, 1.3], [b, 1.9, 1.3], [b, 1, 0], [a, 1, 0]], i % 2 ? WHITE : paint(c), false); poly(q, [[a, 1, 0], [b, 1, 0], [b, 3.5, -1.5], [a, 3.5, -1.5]], i % 2 ? WHITE : paint(c), false) } }
  const seat: Draw = (q, f) => { for (const x of [-3.6, 3.6]) { box(q, x - 0.2, 0, -0.8, 0.4, 1.6, 1.6, TEAL); bar(q, [x, 1.6, -0.6], [x, 3.6, -1.1], 0.24, TEAL) } box(q, -4.4, 1.6, -0.9, 8.8, 0.24, 1.9, WOOD); box(q, -4.4, 2.4, -1.1, 8.8, 1.1, 0.2, WOOD); f.line([-4.4, 1.86, 0], [4.4, 1.86, 0]) }
  const ROWS = [-292, -262, -134, -66, 84]
  ROWS.forEach((z, i) => { for (const x of [286, 324]) { at(pole, x, z); s.wall(x, z, 1.8, 1.8, 20) } at(flags([286, 18.4, z], [324, 18.4, z]), 0, 0); if (i !== 1 && ROWS[i + 1] - z < 80) for (const x of [286, 324]) at(flags([x, 18.4, z], [x, 18.4, ROWS[i + 1]]), 0, 0) })
  ;[[305, -66], [305, -134], [272, -150], [272, -44], [350, -62], [350, -130], [272, -210], [272, -250], [305, -278], [272, 84], [350, 78]].forEach(([x, z], i) => { at(palm(i + 3), x, z, i * 1.3); s.wall(x, z, 5.4, 5.4, 16) })
  for (const [x, z, t] of [[305, -58, 0], [305, -142, Math.PI], [313, -134, Math.PI / 2], [297, -66, -Math.PI / 2], [360, -30, Math.PI / 2], [360, 30, Math.PI / 2], [360, -150, Math.PI / 2]] as const) { at(seat, x, z, t); s.wall(x, z, Math.abs(Math.sin(t)) > 0.5 ? 2.4 : 8.8, Math.abs(Math.sin(t)) > 0.5 ? 8.8 : 2.4, 1.8) }
  for (let i = 0; i < 9; i++) at(chair(TINTS[i % 6]), 340 + (i % 3) * 5, -138 + Math.floor(i / 3) * 5, Math.PI / 2 + (roll() - 0.5) * 0.5)
  yield
  // balloons for sale, and nobody is holding them
  at((q, f) => { box(q, -2.6, 1.4, -1.6, 5.2, 2.6, 3.2, RED); q.add(new T.CylinderGeometry(1.4, 1.4, 0.3, 12).rotateX(Math.PI / 2).translate(-1.4, 1.4, 1.8), GOLD, 40); for (let i = 0; i < 14; i++) { const [x, y, z] = [(roll() - 0.5) * 7, 11 + roll() * 6, (roll() - 0.5) * 6]; const c = paint(TINTS[i % 6]); q.add(new T.SphereGeometry(1.15, 10, 8).scale(1, 1.2, 1).translate(x, y, z), c, 60); f.line([x, y - 1.3, z], [0, 4, 0]) } }, 296, -100)
  s.wall(296, -100, 5.4, 3.6, 5)
  // the hotel, the huts, and whoever left their towel there in the morning
  const WOODEN: Look = { wall: '#f6e2c0', trim: '#fffaf0', base: '#5fb0a8', metal: '#c98a5a', accent: '#e0523f', of: 'clapboard' }
  house(s, p, { x: 310, z: 118, turn: Math.PI, w: 100, d: 40, floors: 4, step: 12, base: 15, win: [4.4, 7], gap: 9, style: 'grid', look: WOODEN, seed: 611, rich: true, roof: [], more: { floors: 1, in: 9, style: 'arch' }, crown: 'dome' })
  at((q, f) => {
    for (let j = 0; j < 3; j++) { box(q, -50, 14 + j * 12, 0, 100, 0.8, 9, WHITE); const low = j ? 14.8 + (j - 1) * 12 : 0; for (let i = 0; i <= 11; i++) { bar(q, [-50 + (i * 100) / 11, low, 8.4], [-50 + (i * 100) / 11, 14 + j * 12, 8.4], 0.6, WHITE); if (j && i < 11) for (let k = 0; k < 4; k++) f.line([-48 + i * 9.1 + k * 2.2, low, 8.4], [-48 + i * 9.1 + k * 2.2, low + 3.2, 8.4]) } if (j) bar(q, [-50, low + 3.2, 8.4], [50, low + 3.2, 8.4], 0.4, WHITE) }
    stripes(q, 30, (u, v) => [[-50 + u * 100, 41, 0], [-50 + v * 100, 41, 0], [-50 + v * 100, 38, 10.4], [-50 + u * 100, 38, 10.4]], RED, WHITE); box(q, -10, 0, 0, 20, 12, 0.6, TEAL); for (const x of [-7, 1]) sheet(q, x, 0, 0.7, 6, 10, glow('#ffe2a0', 0.9))
  }, 310, 118, Math.PI)
  for (let i = 0; i <= 11; i++) s.wall(260 + (i * 100) / 11, 109.6, 0.9, 0.9, 14)
  signs.push({ text: 'HOTEL AUGUST', high: 6, ink: '#e0523f', at: [310, 68.6, 126.6], turn: Math.PI, most: 60 }, { text: 'Stay as long as it lasts', high: 1.8, ink: '#fff3dc', at: [310, 12.9, 117.2], turn: Math.PI, most: 18 })
  TINTS.forEach((c, i) => { const z = 88 - i * 12; at(hut(c), 379, z, Math.PI / 2); s.wall(375, z, 8.4, 9, 13) })
  for (let i = 0; i < 26; i++) {
    const [x, z, c, a] = [392 + roll() * 46, i % 2 ? -52 + roll() * 150 : -126 - roll() * 24, paint(TINTS[i % 6]), roll() * 6]
    at((q) => { box(q, -1.7, 0.1, -3.4, 3.4, 0.12, 6.8, c); box(q, -1.7, 0.22, -2, 3.4, 0.02, 1.2, WHITE, false); if (i % 3 === 0) orb(q, 3, 0.9, 1, 0.9, i % 2 ? RED : GOLD) }, x, z, a)
    if (i % 2) { at((q) => { bar(q, [0, 0, 0], [0.8, 8.4, 0], 0.24, WHITE); tent(q, 5, 7.6, 10, c, WHITE, 10) }, x + 3, z + 2, a); s.wall(x + 3, z + 2, 1, 1, 7) }
  }
  yield
  // a castle that somebody took a long time over
  at((q) => { const sand = paint('#e8c07f'); for (const [x, z, r, h] of [[-3, -3, 1.4, 4], [3, -3, 1.4, 4.6], [3, 3, 1.4, 3.8], [-3, 3, 1.4, 4.2], [0, 0, 1.8, 6.6]]) { can(q, x, 0, z, r, h, sand, 10, r * 0.86); q.add(new T.ConeGeometry(r, 1.6, 10).translate(x, h + 0.8, z), sand, 40) } for (const [a, b, c, d] of [[-3, -3.4, 6, 0.8], [-3, 2.6, 6, 0.8], [-3.4, -3, 0.8, 6], [2.6, -3, 0.8, 6]]) box(q, a, 0, b, c, 2.4, d, sand); poly(q, [[0, 9.6, 0], [1.8, 9, 0], [0, 8.4, 0]], RED); bar(q, [0, 8, 0], [0, 9.8, 0], 0.1, WOOD) }, 412, -132, 0.4)
  s.wall(412, -132, 8, 8, 6)
  // out there
  for (const [x, y, z, r, w] of [[900, 40, -330, 60, 0], [820, 70, 120, 34, 1], [1180, 120, -40, 90, 1], [760, 120, -420, 26, 2], [1500, 150, -560, 120, 1], [980, 190, 330, 44, 2], [700, 46, 210, 15, 1]]) at(island(r, Math.round(x), w), x, z, x, y)
  const boats = [[560, -20], [610, -210], [720, -40], [800, -170], [530, 60]].map(([x, z], i) => ({ i: live.add(posed(boat(['#e0523f', '#3aa8a0', '#ffc23a', '#4f8fd0', '#8f7be0'][i]))), x, z }))
  s.turns.push((_, time) => boats.forEach((b, i) => { const a = time * 0.03 + i * 2; live.set(b.i, b.x + Math.cos(a) * 20, 0.6 + Math.sin(time * 0.8 + i) * 0.5, b.z + Math.sin(a) * 20, -a + Math.PI, 1.2, 0, Math.sin(time * 0.7 + i) * 0.05, Math.sin(time * 0.6 + i * 2) * 0.07) }))
  yield
  // fishing in nothing
  let left: number | null = null
  const [FX, FZ] = [PIER.to + 21, PIER.z + 14]
  const float = live.add(posed((q) => { orb(q, 0, 0, 0, 0.6, RED, 9); can(q, 0, 0.4, 0, 0.2, 0.9, WHITE, 6) }))
  s.turns.push((dt, time) => {
    live.set(float, FX + 26, left === null ? -9 : 0.8 + (left < 0 ? -0.7 + Math.sin(time * 26) * 0.3 : Math.sin(time * 1.6) * 0.16), FZ + 8, 0, left === null ? 0 : 1)
    if (left === null) return
    const before = left
    left -= dt
    if (before > 0 && left <= 0) { sound.splash(); say('Something pulls. Down, or whatever that is') }
    if (left < -2.2) { left = null; say('It let go. It had a point') }
  })
  s.act(FX, FZ, 6, () => (left === null ? 'E: cast a line into nothing' : left > 0 ? 'Wait for it' : 'E: pull!'), () => {
    if (left === null) { left = 3 + Math.random() * 7; return sound.scratch() }
    const early = left > 0
    left = null
    if (early) return say('Too early. It wasn’t even there yet')
    sound.chime(false)
    say(pick(CATCH))
  })
  s.someone('Ferry, who fishes', 'stilt', '#7ac8ff', '#e0a52c', PIER.to + 20, PIER.z - 6, 0, ['Forty years, and I have never caught the same nothing twice', 'You have to be quiet. Not for the fish. It just suits the place'], -Math.PI / 2).alien.root.position.y = PIER.y
  picnic(s, sound, at)
  s.someone('Mimm', 'blob', '#ff9ab8', '#3aa8a0', 300, -70, 14, ['We go home tomorrow. We always go home tomorrow', 'Have you been up on the wheel? One can see the night from there'])
}

/**
 * Three of those who ran the inns, down here for an afternoon: a pot, somebody small who counts boards, and somebody at the end of the pier.
 * They have no names and don't say what they are, and nobody on the site or in the notebook does either (docs/progression.md, exo:pier).
 */
function picnic(s: Stage, sound: Around['sound'], at: Put) {
  const [x, z, y] = [PIER.from + 164, PIER.z + 8, PIER.y]
  at((q) => {
    // low enough for whoever is as high as a table
    box(q, -3, 0, -1.4, 6, 0.7, 2.8, made('planks', '#a87848', { size: 1, wear: 1 })); box(q, -3.2, 0.7, -1.6, 6.4, 0.24, 3.2, TEAL)
    can(q, -0.7, 0.94, 0, 1.15, 1.3, paint('#544c78'), 16, 1.25); can(q, -0.7, 2.1, 0, 1.05, 0.2, paint('#e08a3a'), 16); q.add(new T.TorusGeometry(1.22, 0.11, 6, 18).rotateX(Math.PI / 2).translate(-0.7, 2.24, 0), paint('#6d6590'), 40)
    bar(q, [-0.5, 2.2, 0.1], [0.3, 3.4, 0.5], 0.14, WOOD)
    for (let i = 0; i < 4; i++) can(q, 1.9, 0.94 + i * 0.22, 0.3, 0.42, 0.2, i % 2 ? WHITE : paint('#e8637a'), 12, 0.6)
    // a lamp like those in front of the inns. It is not lit
    bar(q, [3.6, 0, 1], [3.6, 6.4, 1], 0.24, WOOD); bar(q, [3.6, 6.3, 1], [2.7, 6.3, 1], 0.18, WOOD); can(q, 2.7, 5, 1, 0.42, 0.9, paint('#8f8aa8'), 8); q.add(new T.ConeGeometry(0.6, 0.5, 8).translate(2.7, 6.1, 1), paint('#544c78'), 40)
  }, x, z, 0, y)
  s.wall(x, z, 6.6, 3.4, y + 6)
  s.someone('Somebody with a ladle', 'pell', '#a585dc', '#3f8f8a', x - 0.6, z + 3, 0, ['Sit, sit. It is nearly done. It has been nearly done for a while, and that is how one can tell that it is good', 'We only came down for the afternoon', 'There is always one bowl too many. We have never found out whose', 'Have you come far? You look like far']).alien.root.position.y = y
  const small = s.someone('Somebody small', 'pell', '#b896ea', '#ffc23a', x - 14, PIER.z, 9, ['I counted the boards. Then I counted them back. There is one more on the way back', 'The boots will fit soon. Everybody says so', 'We have a lamp! It isn’t on. It is for later'])
  small.alien.root.position.y = y; small.alien.root.scale.setScalar(0.72)
  s.someone('Somebody at the end of the pier', 'pell', '#9a7ad2', '#c8584a', PIER.to + 20, PIER.z + 25, 0, ['Shh. This is the good part', 'It has been going down ever since we got here. No hurry', 'You may lean on me. People do'], -Math.PI / 2).alien.root.position.y = y
  s.act(x - 0.6, z - 3.6, 4, 'E: have a bowl of soup', () => { sound.munch(); say(pick(['It is hot, and tastes of whatever one missed most', 'Somebody watches until the bowl is empty. Then it is full again', 'You ask what is in it. “An afternoon,” they say'])) }, y)
}

type Put = (draw: Draw, x: number, z: number, turn?: number, y?: number, k?: number) => void
function pier(at: Put) {
  const y = PIER.y
  at((q, f) => {
    const plank = made('planks', '#d8a06c', { size: 2, wear: 2, turn: 90 })
    box(q, PIER.from, y - 0.7, PIER.z - PIER.half, PIER.to - PIER.from, 0.7, PIER.half * 2, plank); box(q, PIER.to - 24, y - 0.7, PIER.z - 34, 48, 0.7, 68, plank)
    poly(q, [[PIER.from - 24, 0.14, PIER.z - PIER.half], [PIER.from, y, PIER.z - PIER.half], [PIER.from, y, PIER.z + PIER.half], [PIER.from - 24, 0.14, PIER.z + PIER.half]], plank)
    for (let x = PIER.from + 6; x < PIER.to + 20; x += 15) for (const k of [-1, 1]) { const wide = x > PIER.to - 24 ? 32 : PIER.half - 1; bar(q, [x, -1, PIER.z + k * wide], [x, y - 0.7, PIER.z + k * wide], 1.2, WOOD); if (x < PIER.to - 24) bar(q, [x, 0, PIER.z + k * wide], [x + 15, y - 1, PIER.z + k * wide], 0.4, WOOD) }
    const rail = (a: Corner, b: Corner) => {
      for (const h of [2, 3.6]) bar(q, [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.3, WHITE)
      const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 7.5)
      for (let i = 0; i <= n; i++) { const [x, z] = [a[0] + ((b[0] - a[0]) * i) / n, a[2] + ((b[2] - a[2]) * i) / n]; bar(q, [x, a[1], z], [x, a[1] + 3.9, z], 0.4, WHITE); if (i < n) f.line([x, a[1] + 2, z], [x + (b[0] - a[0]) / n, a[1] + 3.6, z + (b[2] - a[2]) / n]) }
    }
    for (const k of [-1, 1]) { rail([PIER.from, y, PIER.z + k * PIER.half], [PIER.to - 24, y, PIER.z + k * PIER.half]); rail([PIER.to - 24, y, PIER.z + k * PIER.half], [PIER.to - 24, y, PIER.z + k * 34]); rail([PIER.to - 24, y, PIER.z + k * 34], [PIER.to + 24, y, PIER.z + k * 34]) }
    rail([PIER.to + 24, y, PIER.z - 34], [PIER.to + 24, y, PIER.z + 34])
    // lamps along it, and bulbs from one to the next
    for (const k of [-1, 1]) {
      let last: Corner | null = null
      for (let x = PIER.from + 4; x < PIER.to - 20; x += 26) {
        const t: Corner = [x, y + 14, PIER.z + k * (PIER.half - 0.6)]
        bar(q, [x, y, t[2]], t, 0.5, paint('#4a6a70')); can(q, x, y, t[2], 0.9, 1.4, paint('#4a6a70'), 8); orb(q, x, y + 15, t[2], 1.1, glow('#fff0c0'), 9)
        if (last) { const from = last[0]; const line = Array.from({ length: 11 }, (_, i): Corner => [from + (26 * i) / 10, y + 14 - Math.sin((i / 10) * Math.PI) * 3, t[2]]); q.line(...line); line.slice(1, 10).forEach((c, i) => orb(q, c[0], c[1] - 0.4, c[2], 0.34, glow(['#ffd45c', '#ff8a6a', '#fff3dc'][i % 3]), 6)) }
        last = t
      }
    }
    // benches, buckets, rods that somebody leaned there years ago
    for (let i = 0; i < 6; i++) { const [x, k] = [PIER.from + 20 + i * 32, i % 2 ? 1 : -1]; const z = PIER.z + k * (PIER.half - 3); box(q, x, y + 1.3, z - 0.8, 6, 0.3, 1.6, TEAL); box(q, x, y + 1.6, z + k * 0.8 - 0.15, 6, 1.7, 0.3, TEAL); for (const u of [0.5, 5]) box(q, x + u, y, z - 0.7, 0.4, 1.3, 1.4, paint('#4a4668')); can(q, x + 9, y, z, 0.8, 1.3, i % 3 ? GOLD : RED, 10, 1); bar(q, [x + 11, y, z], [x + 13, y + 10, z + k * 7], 0.13, WOOD); q.line([x + 13, y + 10, z + k * 7], [x + 13, 0.6, z + k * 9]) }
  }, 0, 0)
  // what stands at the end of it: a pavilion for dancing, with nobody to say when it is over
  at((q) => {
    can(q, 0, 0, 0, 15, 0.8, WHITE, 16)
    for (let i = 0; i < 8; i++) { const [a, b] = turned(0, 0, i * 45 + 22, [0, 13.4]); bar(q, [a, 0.8, b], [a, 12, b], 0.8, WHITE); const [c, d] = turned(0, 0, i * 45 + 67, [0, 13.4]); for (let k = 0; k < 7; k++) { const u = k / 6; orb(q, a + (c - a) * u, 11 - Math.sin(u * Math.PI) * 1.6, b + (d - b) * u, 0.32, glow('#ffe2a0'), 6) } }
    tent(q, 16.6, 12.6, 22, RED, WHITE, 16); bar(q, [0, 22, 0], [0, 29, 0], 0.3, WOOD); poly(q, [[0, 29, 0], [5, 27.6, 0], [0, 26, 0]], GOLD); can(q, 0, 0.8, 0, 3.4, 1.2, TEAL, 14); can(q, 0, 2, 0, 0.4, 3.6, paint('#4a4668'), 8); q.add(new T.ConeGeometry(2, 3, 14, 1, true).rotateX(1.2).translate(0, 6, 1), GOLD, 40)
  }, PIER.to + 2, PIER.z, 0, y)
}
/** The wheel, which one can go around on, and the railway, which one is glad not to. */
function ride(s: Stage, { sound, eyes, to }: Pick<Around, 'sound' | 'eyes' | 'to'>, at: Put, signs: Sign[], live: Troupe) {
  const { r: R, many } = WHEEL
  const spin = new T.Group()
  new Pile().put((q, f) => {
    for (const e of [-3.4, 3.4]) {
      const on = (r: number, a: number): Corner => [e, Math.cos(a) * r, Math.sin(a) * r]
      for (const [r, t, c] of [[R, 1, RED], [R - 7, 0.6, WHITE]] as const) for (let i = 0; i < many * 3; i++) bar(q, on(r, (i / many / 3) * 6.2832), on(r, ((i + 1) / many / 3) * 6.2832), t, c)
      for (let i = 0; i < many; i++) { const [a, b] = [(i / many) * 6.2832, ((i + 0.5) / many) * 6.2832]; bar(q, on(4, a), on(R, a), 0.6, WHITE); f.line(on(R - 7, a), on(R, b), on(R - 7, b * 2 - a)); for (let k = 1; k < 7; k++) { const p = on(4 + k * 7.4, a); orb(q, p[0] * 1.16, p[1], p[2], 0.6, glow(['#ffe2a0', '#ff8a6a', '#8fe6d8'][(i + k) % 3]), 6) } }
    }
    for (let i = 0; i < many; i++) { const a = (i / many) * 6.2832; bar(q, [-3.4, Math.cos(a) * R, Math.sin(a) * R], [3.4, Math.cos(a) * R, Math.sin(a) * R], 0.6, GOLD) }
    q.add(new T.CylinderGeometry(4, 4, 9, 18).rotateZ(Math.PI / 2), GOLD, 40)
  }).build(spin, { dress })
  spin.position.set(WHEEL.x, WHEEL.high, WHEEL.z)
  s.root.add(spin)
  at((q) => {
    for (const e of [-1, 1]) { for (const k of [-1, 1]) { bar(q, [e * 11, 0, k * 26], [e * 5, WHEEL.high, 0], 2, TEAL); box(q, e * 11 - 3, 0, k * 26 - 3, 6, 2, 6, WHITE) } bar(q, [e * 9, 22, -17], [e * 9, 22, 17], 1, TEAL) }
    box(q, -7, 0, -8, 14, 3.4, 16, made('planks', '#d8a06c', { size: 2 })); box(q, -11.5, 0, -5, 4.5, 1.7, 10, WHITE); box(q, -12, 0, 12, 5, 9, 5, RED); q.add(new T.ConeGeometry(4.4, 3.4, 4).rotateY(Math.PI / 4).translate(-9.5, 10.7, 14.5), WHITE, 20)
  }, WHEEL.x, WHEEL.z)
  s.floors.push({ x: WHEEL.x, z: WHEEL.z, w: 14, d: 16, turn: 0, y: 3.4 }, { x: WHEEL.x - 9.2, z: WHEEL.z, w: 4.6, d: 10, turn: 0, y: 1.7 })
  // one gets up there by the step, and not by walking into it
  s.wall(WHEEL.x, WHEEL.z, 14, 16, 1.6)
  for (const e of [-1, 1]) for (const k of [-1, 1]) s.wall(WHEEL.x + e * 11, WHEEL.z + k * 26, 6, 6, 20)
  s.wall(WHEEL.x - 9.5, WHEEL.z + 14.5, 5, 5, 10)
  const cab = (c: string) => posed((q) => { const a = paint(c); box(q, -2.7, -7.4, -2.7, 5.4, 0.5, 5.4, WOOD); for (const [x, z, w, d] of [[-2.8, -2.8, 0.3, 5.6], [2.5, -2.8, 0.3, 5.6], [-2.8, -2.8, 5.6, 0.3], [-2.8, 2.5, 5.6, 0.3]]) box(q, x, -7, z, w, 2.4, d, a); for (const x of [-2.6, 2.6]) for (const z of [-2.6, 2.6]) bar(q, [x, -5, z], [x * 0.9, 0.6, z * 0.9], 0.2, WHITE); q.add(new T.ConeGeometry(4.4, 2, 8).translate(0, 1.4, 0), a, 20) })
  const cabs = Array.from({ length: many }, (_, i) => live.add(cab(TINTS[i % 6])))
  let by = 0
  let on: { from: number; i: number } | null = null
  const seat = (i: number): [number, number, number] => { const a = by + (i / many) * Math.PI * 2; return [WHEEL.x, WHEEL.high + Math.cos(a) * R, WHEEL.z + Math.sin(a) * R] }
  // the floor of the one somebody sits in
  const pad = { x: 0, z: 0, w: 5, d: 5, turn: 0, y: -99 }
  s.floors.push(pad)
  s.turns.push((dt, time) => {
    by += (dt * Math.PI * 2) / 74
    spin.rotation.x = by
    cabs.forEach((c, i) => { const [x, y, z] = seat(i); live.set(c, x, y, z, 0, 1, 0, Math.sin(time * 0.9 + i) * 0.04) })
    if (!on) return
    const [x, y, z] = seat(on.i)
    Object.assign(pad, { x, z, y: y - 6.9 })
    if (by - on.from > Math.PI * 2 - 0.12) { on = null; pad.y = -99; to(WHEEL.x - 18, WHEEL.z, Math.PI / 2); return say(pick(['That was all of it. It looked larger from below', 'From up there one can see every hour at once. One of them waved'])) }
    to(x, z, eyes().yaw)
  })
  s.act(WHEEL.x - 14, WHEEL.z, 7, 'E: once around for $5', buy(5, () => { let [best, low] = [0, Infinity]; for (let i = 0; i < many; i++) { const y = seat(i)[1]; if (y < low) [best, low] = [i, y] } on = { from: by, i: best }; sound.coin() }), 0)
  signs.push({ text: 'ONCE AROUND, $5', high: 1.5, ink: '#fff3dc', at: [WHEEL.x - 12.2, 7.4, WHEEL.z + 14.5], turn: -Math.PI / 2, most: 4.8 })
  // a wooden railway that goes up, and is sorry
  const track = loop([[290, 8, -272], [330, 9, -284], [384, 34, -278], [424, 66, -250], [432, 60, -206], [418, 22, -172], [398, 14, -160], [392, 34, -188], [400, 50, -226], [372, 40, -258], [338, 22, -266], [304, 26, -258], [282, 14, -262]], 0.5)
  at((q, f) => {
    const n = 150
    const pt = Array.from({ length: n + 1 }, (_, i) => track.at((i / n) * track.long))
    const side = (o: { x: number; y: number; z: number; yaw: number }, k: number): Corner => [o.x + Math.cos(o.yaw) * k, o.y, o.z - Math.sin(o.yaw) * k]
    for (let i = 0; i < n; i++) {
      const [a, b] = [pt[i], pt[i + 1]]
      for (const k of [-1.7, 1.7]) bar(q, side(a, k), side(b, k), 0.34, RED)
      bar(q, side(a, -2.4), side(a, 2.4), 0.3, WHITE)
      if (i % 3) continue
      for (const k of [-2, 2]) { const [x, y, z] = side(a, k); bar(q, [x, 0, z], [x, y, z], 0.5, WHITE); for (let h = 8; h < y; h += 9) f.line([x, h, z], side({ ...pt[Math.min(n, i + 3)], y: h }, k)) }
      const [c, d] = [side(a, -2), side(a, 2)]
      for (let h = 6; h + 8 < a.y; h += 10) bar(q, [c[0], h, c[2]], [d[0], h + 8, d[2]], 0.24, WHITE)
    }
  }, 0, 0)
  const FACES = ['#8fd66a', '#ff9a6a', '#7ac8ff'].map(paint)
  const carts = [0, 1, 2].map((i) => live.add(posed((q) => { box(q, -1.7, 0.3, -2.6, 3.4, 1.9, 5.2, paint(TINTS[i])); box(q, -1.4, 1.6, -0.4, 2.8, 2, 0.5, WHITE); for (const k of [-0.7, 0.7]) { orb(q, k, 3.2, -1, 0.7, FACES[i], 9); orb(q, k, 3.4, -1.55, 0.24, WHITE, 6); bar(q, [k, 2.6, -1], [k * 1.5, 5, -1.4], 0.24, FACES[i]) } })))
  let [mile, fast] = [0, 20]
  s.turns.push((dt) => { const o = track.at(mile); fast = Math.max(11, Math.min(62, fast + (Math.sin(o.pitch) * -32 - (fast - 26) * 0.35) * dt)); mile += fast * dt; carts.forEach((c, i) => { const a = track.at(mile - i * 6); live.set(c, a.x, a.y + 0.2, a.z, a.yaw, 1, 0, a.pitch) }) })
  s.wall(356, -270, 152, 34, 6); s.wall(412, -206, 42, 96, 6)
}
