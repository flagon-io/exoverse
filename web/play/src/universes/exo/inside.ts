/**
 * Allhours, the one city on Exo, the last planet. Every hour of every universe goes on here at once, each in a district of its own, and
 * where two of them meet there is no dusk in between: the hour changes in the middle of the street. So one arrives with one foot at midnight
 * and one at nine in the morning, on an avenue that has both of them down to its end, where it is always the last song.
 *
 *   x < 0  the Late Mile: midnight, raining (exomile.ts)      x > 0  the Lobby: nine in the morning (here)
 *   on the line between them the bar (exobar.ts)              x > 250  Endless August, the fair and the pier (exofair.ts)
 *   z < -250  the Pit and the great stage, under the Booth    z > 60  Backstage (both in exoshow.ts)
 *   all around it, whatever keeps one in (exoedge.ts)
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { within } from '@/rules/base/cells'
import { beyond } from '@/rules/places/bounds'
import { BOWL, bowlAt, CITY, LOT } from '@/rules/places/allhours'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar, ring } from '@/scene/space/surface'
import { type Maker, pick } from '@/game/places/towns'
import { encores } from './encore'
import { edges } from './exoedge'
import { halfPast } from './exobar'
import { august } from './exofair'
import { HANDS } from './exohand'
import { lateMile, MILE, wet } from './exomile'
import { can, type House, house, type Look, orb, shop, tower, tube } from '@/scene/kit/exoparts'
import { backstage, pit } from './exoshow'
import { dress, dressAll, glow, heavens, HOURS, LINE, pane, rain } from '@/scene/kit/hours'
import { atDistance, box, crowd, type Draw, letter, loop, paint, Pile, poly, posed, say, sheet, type Sign, troupe } from '@/scene/kit/kit'
import { large } from '@/scene/kit/large'
import type { Steps } from '@/engine/render/warm'

const SIDE = 62
const EAST = -Math.PI / 2
const WEST = Math.PI / 2
const MORNING: Look[] = [
  { wall: '#f8efe0', trim: '#ffffff', base: '#e8b89a', metal: '#8a9ab0', accent: '#3aa8a0' },
  { wall: '#f2a58a', trim: '#fff6e8', base: '#c8705a', metal: '#7a8aa0', accent: '#ffc23a', of: 'brick' },
  { wall: '#a8dcd4', trim: '#ffffff', base: '#5fa8a0', metal: '#7a8aa0', accent: '#f0705a' },
  { wall: '#fbdc8f', trim: '#fffaf0', base: '#d9a04a', metal: '#8a9ab0', accent: '#4f8fd0', of: 'plaster' },
]
const LATE: Look[] = [
  { wall: '#8a7ab0', trim: '#d0c0e8', base: '#5a4a80', metal: '#6a6690', accent: '#ff7ac0' },
  { wall: '#b0705f', trim: '#e8c0a0', base: '#70444a', metal: '#5a5670', accent: '#4fe6ff', of: 'brick' },
  { wall: '#6a8aa8', trim: '#c0d8e8', base: '#456080', metal: '#4a5a70', accent: '#ffd84a' },
]
/** Trees that somebody waters, since it hasn't rained on this side yet. */
const tree = (seed: number): Draw => (q, f) => { const roll = dice(seed); const [t, a, b] = ['#8a6248', ['#5fae5a', '#7ab84f', '#4fa070'][seed % 3], ['#8fcf6a', '#a8d85f', '#7ac890'][seed % 3]].map(paint); can(q, 0, 0, 0, 3, 1, paint('#d8d0c0'), 12); bar(q, [0, 1, 0], [0.3, 8, 0.2], 0.9, t); for (let i = 0; i < 6; i++) { const [x, y, z, r] = [(roll() - 0.5) * 5, 9 + roll() * 4.6, (roll() - 0.5) * 5, 2.2 + roll() * 1.3]; q.add(new T.IcosahedronGeometry(r, 1).translate(x, y, z), i % 2 ? a : b, 34); f.line([x - r * 0.4, y, z + r], [x, y + r * 0.3, z + r], [x + r * 0.4, y, z + r]) } }
const lampPost: Draw = (q) => { const m = paint('#5a6480'); can(q, 0, 0, 0, 1, 1.6, m, 10); bar(q, [0, 1.6, 0], [0, 15, 0], 0.5, m); for (const k of [-1, 1]) { bar(q, [0, 14, 0], [k * 2.4, 15.4, 0], 0.3, m); orb(q, k * 2.6, 14.6, 0, 1, glow('#fff0c8'), 10); can(q, k * 2.6, 15.4, 0, 1.1, 0.4, m, 10, 0.5) } }
const car = (c: string, taxi = false): Draw => (q, f) => {
  const [a, dark, w] = [paint(c), paint('#3a3a50'), paint('#fff6e0')]
  box(q, -3.1, 1.1, -7, 6.2, 2, 14, a); q.prism([[-2.7, -2.8], [2.7, -2.8], [2.7, 5], [-2.7, 5]], 3.1, 5.6, a, pane(0.8)); for (const z of [-2.8, 1.1, 5]) box(q, -2.75, 3.1, z - 0.16, 5.5, 2.5, 0.3, a, false)
  for (const x of [-2.9, 2.9]) for (const z of [-4.4, 4.4]) { q.add(new T.CylinderGeometry(1.35, 1.35, 0.8, 12).rotateZ(Math.PI / 2).translate(x, 1.35, z), dark, 40); q.add(new T.CylinderGeometry(0.6, 0.6, 0.9, 8).rotateZ(Math.PI / 2).translate(x, 1.35, z), w, 40) }
  for (const k of [-2.2, 2.2]) { q.add(new T.CircleGeometry(0.55, 10).rotateY(Math.PI).translate(k, 2.3, -7.06), glow('#fff6c0'), 90); box(q, k - 0.6, 2, 7, 1.2, 0.6, 0.1, glow('#ff4a4a'), false) } box(q, -3.2, 1, -7.3, 6.4, 0.5, 0.5, w); box(q, -3.2, 1, 6.9, 6.4, 0.5, 0.5, w)
  if (taxi) { box(q, -1.1, 5.6, 0.2, 2.2, 0.9, 1.2, glow('#ffe45c')); for (let i = 0; i < 14; i++) for (const k of [-3.14, 3.14]) q.triangles([[k, 2.6, -7 + i], [k, 2.6, -6.5 + i], [k, 3, -6.5 + i], [k, 2.6, -7 + i], [k, 3, -6.5 + i], [k, 3, -7 + i]], i % 2 ? dark : w) } else f.line([-3.14, 2.4, -6], [-3.14, 2.4, 6])
}

export const exo: Maker = function* (s, around) {
  const { sound } = around
  const roll = dice(2026)
  const signs: Sign[] = []
  const live = troupe(s.root, 580 + HANDS, { dress })
  heavens(s.root)
  const drops = rain(s.root)
  s.turns.push((dt) => { HOURS.hTime.value += dt; drops.visible = s.me.x < 90 && s.me.z < 100 && s.me.z > -320 })
  const [ground, near, mile, rooms, bar_, fair, show, far] = Array.from({ length: 8 }, () => new Pile())
  yield

  // ---------- the ground, and the line ----------
  const [road, walk, pale] = [paint('#a8a4b4'), made('ashlar', '#d9d0c4', { size: 1.5 }), paint('#f4ecdc')]
  ground.put((q) => {
    // all of it a little higher the further out it is, or it would argue with the land about who is on top
    const sizes: [number, number, T.Color][] = [[0, 700, paint('#b8b0ac')], [700, 1300, paint('#a8a4ac')], [1300, 2460, paint('#9a9aa8')]]
    for (const [a, b, c] of sizes) for (let i = 0; i < 48; i++) { const [u, v] = [(i / 48) * 6.2832, ((i + 1) / 48) * 6.2832]; const at = (r: number, t: number): Corner => [Math.sin(t) * r, 0.02 + r * 0.0002, Math.cos(t) * r - 100]; q.triangles([at(a, u), at(b, u), at(b, v), at(a, u), at(b, v), at(a, v)], c) }
  })
  near.put((q, f) => {
    const y = 0.05 + 0.1
    q.flat([[-38, 60], [38, 60], [38, -250], [-38, -250]], () => y, road)
    for (const k of [-1, 1]) for (const [a, b] of k < 0 ? [[60, MILE.south], [MILE.north, -250]] : [[60, -76], [-116, -250]]) box(q, k < 0 ? -SIDE : 38, 0, b, SIDE - 38, 0.5, a - b, walk)
    box(q, -28, 0, -204, 56, 0.5, 32, walk)
    // the Mile, First Street, and the round place in front of the stage
    q.flat([[-348, -97], [-38, -97], [-38, -147], [-348, -147]], () => y, made('cobbles', '#a49fb8', { size: 2 })); q.flat([[38, -77], [256, -77], [256, -115], [38, -115]], () => y, made('ashlar', '#ecdcc4', { size: 1.5, wear: 1 }))
    q.flat([[BOWL.x, LINE.pit], ...Array.from({ length: 25 }, (_, i) => bowlAt(1 + i / 24, 0.5)), [-BOWL.x, LINE.pit]], () => y, made('hex', '#a898b8', { size: 8 })); q.flat([[-LOT.x, 60], [LOT.x, 60], [LOT.x, LOT.to], [-LOT.x, LOT.to]], () => y, made('concrete', '#a8a4b0', { size: 2 }))
    // lanes, and where one crosses
    for (const k of [-19, 19]) for (let z = 50; z > -244; z -= 12) if (Math.abs(z + 128) > 36) q.flat([[k - 0.3, z], [k + 0.3, z], [k + 0.3, z - 6], [k - 0.3, z - 6]], () => y + 0.02, pale)
    for (const z of [-10, -84, -168, -236]) for (let x = -36; x < 36; x += 4.6) if (Math.abs(x + 1.1) > 2.4) q.flat([[x, z + 4], [x + 2.4, z + 4], [x + 2.4, z - 4], [x, z - 4]], () => y + 0.03, pale)
    // the line: brass, as it is the only thing here that is meant to last, with a stud for every hour that got lost on it
    for (const [a, b] of [[60, LINE.bar.z + 0.5], [LINE.bar.z - LINE.bar.d - 0.5, -250]]) { box(q, -0.7, 0, b, 1.4, y + 0.1, a - b, paint('#ffc84a')); for (let z = a - 4; z > b; z -= 8) can(q, 0, y + 0.1, z, 0.42, 0.12, paint('#fff3dc'), 8) }
    for (const [x, z] of [[0, 34], [0, -56], [0, -196]]) { const n = 24; const r = z === -56 ? 13 : 9; q.flat(ring(n, r).map(([a, b]) => [a + x, b + z]), () => y + 0.04, paint('#f0e2c8')); q.flat(ring(n, r - 1).map(([a, b]) => [a + x, b + z]), () => y + 0.05, paint('#d8a868')); for (let i = 0; i < 12; i++) { const [a, b] = [Math.sin((i / 12) * 6.283), Math.cos((i / 12) * 6.283)]; q.line([x + a * (r - 3.4), y + 0.07, z + b * (r - 3.4)], [x + a * (r - 1.6), y + 0.07, z + b * (r - 1.6)]) } f.line(...ring(n, r - 1).concat([ring(n, r - 1)[0]]).map(([a, b]): Corner => [a + x, y + 0.07, b + z])) }
    // where the hands would be, if they could agree
    for (const [t, long, c] of [[0, 9.4, '#ff4fa0'], [-Math.PI / 2, 6.4, '#1f8f8a'], [0, 9, '#1f8f8a']] as const) { const [a, b] = [Math.sin(t), -Math.cos(t)]; q.flat([[-b * 0.6, -56 + a * 0.6], [b * 0.6, -56 - a * 0.6], [a * long, -56 + b * long]], () => y + 0.08, paint(c)) }
    for (const z of [30, 4, -26, -48, -72]) wet(q, -48 + (z % 3), z, 12, 14, ['#ff4fa0', '#4fe6ff', '#ffd84a'][Math.abs(z) % 3], z + 90)
    for (let i = 0; i < 7; i++) wet(q, -12 - (i % 3) * 7, 40 - i * 21, 7, 20, ['#ff4fa0', '#4fe6ff'][i % 2], i + 5)
  })
  yield
  // the names of both, on the road, for whoever comes in between them
  signs.push({ text: '00:00', high: 9, ink: '#ff9ad0', at: [-14, 0.24, 1], lean: -Math.PI / 2, most: 19 }, { text: '09:00', high: 9, ink: '#d9604a', at: [14, 0.24, 1], lean: -Math.PI / 2, most: 19 }, { text: 'MIND THE HOUR', high: 1.5, ink: '#fff3dc', at: [-9, 0.24, 8.4], lean: -Math.PI / 2, most: 13 }, { text: 'MIND THE HOUR', high: 1.5, ink: '#6a5648', at: [9, 0.24, 8.4], lean: -Math.PI / 2, most: 13 })
  yield

  // ---------- the avenue ----------
  const base = { rich: true, step: 11.6, win: [4.6, 7] as [number, number] }
  const houses: House[] = [
    { ...base, x: -SIDE, z: 33, turn: WEST, w: 50, d: 46, floors: 6, gap: 7.8, style: 'bay', look: LATE[1], seed: 11, roof: [0, 2] },
    { ...base, x: -SIDE, z: -18, turn: WEST, w: 50, d: 46, floors: 8, gap: 6.6, style: 'bands', look: LATE[2], seed: 12, roof: [1, 4] },
    { ...base, x: -SIDE, z: -70, turn: WEST, w: 52, d: 46, floors: 7, gap: 8, style: 'arch', look: LATE[0], seed: 13, roof: [], more: { floors: 3, in: 7 }, crown: 'spike' },
    { ...base, x: -SIDE, z: -174, turn: WEST, w: 52, d: 46, floors: 9, gap: 7.4, style: 'fins', look: LATE[2], seed: 14, roof: [4], more: { floors: 4, in: 8 }, crown: 'dome' },
    { ...base, x: -SIDE, z: -225, turn: WEST, w: 49, d: 46, floors: 6, gap: 7.4, style: 'grid', look: LATE[1], seed: 15, roof: [3, 0] },
    { ...base, x: SIDE, z: 50, turn: EAST, w: 20, d: 60, floors: 7, gap: 8, style: 'arch', look: MORNING[1], seed: 21, roof: [3] },
    { ...base, x: SIDE, z: -141, turn: EAST, w: 50, d: 46, floors: 7, gap: 7.8, style: 'bay', look: MORNING[3], seed: 22, roof: [], more: { floors: 4, in: 8, style: 'arch' }, crown: 'dome' },
    { ...base, x: SIDE, z: -192, turn: EAST, w: 50, d: 46, floors: 9, gap: 6.6, style: 'bands', look: MORNING[2], seed: 23, roof: [1, 3] },
    { ...base, x: SIDE, z: -234, turn: EAST, w: 32, d: 46, floors: 6, gap: 7.6, style: 'grid', look: MORNING[1], seed: 24, roof: [0] },
    // First Street
    { ...base, x: 134, z: -116, turn: 0, w: 48, d: 44, floors: 5, gap: 7.6, style: 'bay', look: MORNING[1], seed: 25, roof: [3, 0] },
    { ...base, x: 184, z: -116, turn: 0, w: 48, d: 44, floors: 6, gap: 7.6, style: 'arch', look: MORNING[0], seed: 26, roof: [5] },
    { ...base, x: 230, z: -116, turn: 0, w: 38, d: 44, floors: 4, gap: 8, style: 'grid', look: MORNING[2], seed: 27, roof: [3] },
    { ...base, x: 184, z: -76, turn: Math.PI, w: 44, d: 44, floors: 5, gap: 7.6, style: 'grid', look: MORNING[3], seed: 28, roof: [1, 2] },
    { ...base, x: 230, z: -76, turn: Math.PI, w: 38, d: 44, floors: 6, gap: 7.4, style: 'bay', look: MORNING[2], seed: 29, roof: [0] },
  ]
  for (const h of houses) house(s, near, h)
  yield
  // what is on the ground floor of each: a front to look into
  const SHOPS: [z: number, w: number, title: string, neon: string, west: boolean][] = [[33, 46, 'PAWN & PRESENT', '#ff4fa0', true], [-18, 46, 'ALL-NIGHT PHARMACY', '#7dffb0', true], [-70, 46, 'KARAOKE, SILENT', '#4fe6ff', true], [-174, 46, 'A LAST SLICE', '#ff8a4a', true], [-225, 44, 'TICKETS, USED', '#ffd84a', true], [-141, 46, 'EGGS AT NINE', '#e0523f', false], [-192, 46, 'BANK OF MINUTES', '#1f8f8a', false], [-234, 28, 'UMBRELLAS (SOON)', '#4f6fd0', false], [50, 17, 'NEWS, FRESH', '#d9604a', false]]
  for (const [z, w, title, neon, west] of SHOPS) {
    const turn = west ? WEST : EAST
    near.put(shop(w, neon, west), west ? -SIDE : SIDE, 0, z, turn)
    signs.push({ text: title, high: 2.8, ink: west ? neon : '#fffaf0', at: [(west ? -1 : 1) * (SIDE - (west ? 1.75 : 1.5)), 13.2, z], turn, most: w - 5 })
  }
  yield
  // the same along First Street, and on the boards at the end of it
  const MORE: [x: number, z: number, turn: number, w: number, title: string, color: string][] = [[134, -116, 0, 44, 'TOAST, PLAIN', '#e0703f'], [184, -116, 0, 44, 'SPARE KEYS', '#3a8fb0'], [230, -116, 0, 34, 'THE SECOND SOCK', '#8a6ad0'], [184, -76, Math.PI, 40, 'MAPS OF HERE', '#d9604a'], [230, -76, Math.PI, 34, 'A GOOD LAMP', '#1f8f8a'], [249, -139, WEST, 40, 'POSTCARDS, UNSENT', '#e0523f'], [249, -53, WEST, 40, 'SWIMWEAR FOR SHADOWS', '#3aa8a0']]
  for (const [x, z, turn, w, title, color] of MORE) { near.put(shop(w, color, false), x, 0, z, turn); signs.push({ text: title, high: 2.8, ink: '#fffaf0', at: [x + Math.sin(turn) * 1.5, 13.2, z + Math.cos(turn) * 1.5], turn, most: w - 5 }) }
  // signs that stand on the roofs of midnight, and the arrows that nobody follows
  near.put((q) => { for (let i = 0; i < 7; i++) bar(q, [-66, 85.6, 14 - i * 9.6], [-66, 100, 14 - i * 9.6], 0.5, paint('#5a5670')); bar(q, [-66, 86, 16], [-66, 86, -46], 0.6, paint('#5a5670')); bar(q, [-66, 99, 16], [-66, 99, -46], 0.6, paint('#5a5670')) })
  signs.push({ text: 'NEVER CLOSED', high: 12, ink: '#ff6fb4', at: [-65, 116.6, -18], turn: WEST, most: 62 })
  signs.push({ text: 'THE LATE MILE', high: 5, ink: '#4fe6ff', at: [-61, 33, -122], turn: WEST, most: 40 }, { text: 'FIRST STREET', high: 3, ink: '#fffaf0', under: '#1f8f8a', at: [66, 24, -96], turn: EAST, most: 26 })
  near.put((q) => { for (const [y, c] of [[29.6, '#ff4fa0'], [36.4, '#ffd84a']] as const) tube(q, [[-61.6, y, -147], [-61.6, y, -97]], c, 0.5); bar(q, [-62.4, 33, -148], [-62.4, 33, -96], 0.8, paint('#4a4470')); for (const z of [-104, -140]) tube(q, [[-61.4, 27, z - 3], [-61.4, 23.4, z], [-61.4, 27, z + 3]], '#ffd84a', 0.5); bar(q, [66.4, 24, -116], [66.4, 24, -76], 0.6, paint('#8a9ab0')) })
  yield

  // ---------- the Lobby ----------
  yield
  yield* lobby(near, rooms, signs)
  const HALL = { x: SIDE + 46, z: -19, w: 92, d: 110 }
  s.floors.push({ x: HALL.x, z: HALL.z, w: HALL.w, d: HALL.d, turn: 0, y: 0.6 })
  s.wall(SIDE + 92, HALL.z, 3, HALL.d, 60); s.wall(HALL.x, 36.4, HALL.w, 2.4, 60); s.wall(HALL.x, -74.6, HALL.w, 2.4, 60)
  for (let i = 0; i <= 5; i++) s.wall(SIDE + 1.6, 34.4 - i * 21.6, 4, 4, 50)
  s.wall(HALL.x, HALL.z, HALL.w, HALL.d, 70, 0, 44)
  s.wall(SIDE + 76, -19, 6, 74, 5); s.wall(SIDE + 20, 24, 9, 9, 7)
  for (let i = 0; i < 4; i++) s.wall(SIDE + 50, -46 + i * 14, 34, 0.7, 3.4)
  const CLERKS: [string, Parameters<typeof s.someone>[1], string, string[]][] = [['Window 1: Endings', 'keeper', '#7ac8ff', ['One ending, one passenger. Two if it is a happy one', 'Fill in this form with what you would have said']], ['Window 2: Refunds', 'stilt', '#ff9a6a', ['We refund time in minutes, and only small ones', 'It says here that you enjoyed it. Then it is not a refund']], ['Window 3: Everything else', 'twins', '#8fd66a', ['You are in the wrong queue. This is all of the right queue', 'Is it bigger than a year? Then take it to the freight entrance']]]
  CLERKS.forEach(([name, shape, skin, lines], i) => s.someone(name, shape, skin, '#e0523f', SIDE + 82, -42 + i * 23, 0, lines, Math.PI / 2))
  s.act(SIDE + 70, -30.6, 5, 'E: take a number', () => { sound.beep(false); say(pick(['You are number 9,114,302. They are at 4', 'Your number is a drawing of a duck', 'It says “soon”. The ticket is from last year', 'You get the number of the one before you. They get yours'])) })
  yield
  // the auction: on the hour, which here means all the time
  const LOTS = ['the last episode of something you liked', 'a summer, slightly used', 'the word that was on the tip of your tongue', 'a band that split up over a sandwich', 'the good umbrella', 'a town, with the people still in it', 'a planet’s worth of single socks', 'the argument you had in the shower, and won']
  let [gavel, bid, lot] = [0, 40, 0]
  s.turns.push((dt) => { gavel += dt; const close = Math.hypot(s.me.x - 100, s.me.z + 96) < 30; if (gavel < 5) return; gavel = 0; if (bid > 40 && Math.random() < 0.34) { if (close) { sound.tock(1); say(`Sold, for ${bid} minutes, to the one who only scratched an ear`) } lot = (lot + 1) % LOTS.length; bid = 40 } else { bid += 5 + Math.floor(Math.random() * 30); if (close) say(bid < 80 ? `“Who gives me ${bid} minutes for ${LOTS[lot]}?”` : `“${bid} minutes! For ${LOTS[lot]}! Do I hear more?”`) } })
  near.put((q) => { const [w, r] = ['#a8683a', '#d9604a'].map(paint); can(q, 0, 0, 0, 7, 1.4, w, 18); box(q, -2, 1.4, -1.4, 4, 4, 2, r); can(q, 3.8, 1.4, 1, 1.1, 3, paint('#fff3dc'), 12); q.add(new T.SphereGeometry(1.4, 14, 8).translate(3.8, 6, 1), paint('#a8dcf0'), 60); for (let i = 0; i < 10; i++) { const [x, z] = [-9 + (i % 5) * 4.5, 13 + Math.floor(i / 5) * 5]; can(q, x, 0, z, 0.9, 2, paint(i % 2 ? '#5fb0a8' : '#ffc23a'), 10) } }, 104, 0, -96, WEST)
  s.wall(104, -96, 10, 10, 1.6); s.floors.push({ x: 104, z: -96, w: 10, d: 10, turn: 0, y: 1.4 })
  s.someone('Going, the auctioneer', 'bird', '#ffc23a', '#d9604a', 102, -96, 0, ['Going. No, that is my name', 'Everything here ended once. We sell what is left of it, and that is most of it'], -Math.PI / 2)
  s.act(96, -88, 6, 'E: scratch your ear', () => { bid += 60; gavel = 2; sound.tock(1); say(`“${bid} minutes, from the one who has just arrived!” You put your hand down very slowly`) })
  yield
  // cafés outside, on the side with the sun
  for (const [x, z] of [[53, -128], [53, -152], [146, -109], [170, -109], [196, -83], [220, -109], [47, -176], [122, -109]]) { near.put((q) => { can(q, 0, 0, 0, 1.6, 0.3, paint('#8a9ab0'), 12); bar(q, [0, 0, 0], [0, 9.4, 0], 0.24, paint('#fffaf0')); can(q, 0, 2.6, 0, 1.7, 0.2, paint('#fffaf0'), 16); const c = paint(['#e0523f', '#3aa8a0', '#ffc23a'][Math.round(x + z + 999) % 3]); for (let i = 0; i < 10; i++) { const at = (k: number, r: number, y: number): Corner => [Math.cos((k / 10) * 6.283) * r, y, Math.sin((k / 10) * 6.283) * r]; q.triangles([at(i, 4.6, 7.8), at(i + 1, 4.6, 7.8), [0, 10, 0]], i % 2 ? c : paint('#fffaf0')); q.line(at(i, 4.6, 7.8), at(i + 1, 4.6, 7.8)) } for (const t of [0.5, 2.6, 4.7]) { const [a, b] = [Math.cos(t) * 3, Math.sin(t) * 3]; can(q, a, 1.5, b, 0.8, 0.2, c, 10); can(q, a, 0, b, 0.2, 1.5, paint('#8a9ab0'), 6) } can(q, 0.5, 2.8, 0.3, 0.3, 0.5, paint('#e0523f'), 8) }, x, 0.4, z); s.wall(x, z, 3.4, 3.4, 4) }
  // one table stands right on the line. They have been having dinner, and breakfast, for years
  near.put((q) => { const w = paint('#fffaf0'); can(q, 0, 0, 0, 1.8, 0.3, paint('#6a6480'), 14); bar(q, [0, 0, 0], [0, 2.6, 0], 0.3, paint('#6a6480')); can(q, 0, 2.6, 0, 2.6, 0.24, w, 22); for (const k of [-1, 1]) { can(q, k * 3.8, 0, 0, 0.9, 1.7, paint('#b83a5a'), 12); box(q, k * 4.5 - 0.15, 1.7, -0.8, 0.3, 2.2, 1.6, paint('#b83a5a')) } can(q, -1.4, 2.84, 0.6, 0.14, 1.2, w, 6); orb(q, -1.4, 4.3, 0.6, 0.22, glow('#ffb03a'), 6); can(q, -1, 2.84, -0.8, 0.12, 0.9, paint('#8a2a4a'), 7, 0.34); can(q, 1.4, 2.84, 0, 0.8, 0.08, w, 12); orb(q, 1.4, 2.9, 0, 0.3, glow('#ffc23a'), 7); can(q, 1, 2.84, -1, 0.34, 0.6, paint('#3aa8a0'), 9) }, 0, 0.16, -26)
  s.wall(0, -26, 9, 3.6, 4)
  s.someone('Vesper', 'candle', '#d8c8ff', '#7a2f5a', -4, -26, 0, ['We met here. I was on my way home, and Dawn was on the way to work', 'I have never seen what the other one eats for dinner'], -Math.PI / 2)
  s.someone('Dawn', 'bouquet', '#ffb87a', '#3aa8a0', 4, -26, 0, ['It is a mixed marriage. Fifteen hours', 'Pass the salt? It gets here tomorrow'], Math.PI / 2)
  for (const [x, z] of [[44, 48], [44, 14], [44, -30], [44, -62], [44, -214], [78, -109], [112, -83], [152, -83], [246, -109], [44, -240]]) { near.put(tree(Math.round(x + z + 400)), x, 0.4, z, x); s.wall(x, z, 3, 3, 9) }
  for (const k of [-1, 1]) for (const z of [30, -8, -46, -86, -190, -226]) { near.put(lampPost, k * 40, 0.4, z, WEST); s.wall(k * 40, z, 1.4, 1.4, 15) }
  yield
  // what is left standing about on a pavement
  near.put((q, f) => {
    for (const [x, z, c] of [[-44, 40, '#4fe6ff'], [-44, -52, '#ff7ac0'], [-44, -206, '#ffd84a']] as const) { box(q, x - 1.8, 0.5, z - 1.8, 3.6, 8.6, 3.6, paint('#d84a68')); for (const t of [-1.86, 1.86]) sheet(q, x - 1.3, 2.4, z + t, 2.6, 5, glow('#bff4ff')); can(q, x, 9.1, z, 1.2, 0.8, glow(c), 10) }
    for (const [x, z] of [[43, 30], [43, -44]]) { box(q, x - 0.8, 0.5, z - 5, 1.6, 0.3, 10, paint('#c98a5a')); box(q, x + 0.7, 0.8, z - 5, 0.3, 2.6, 10, paint('#c98a5a')); f.line([x - 0.8, 0.86, z], [x + 0.8, 0.86, z]) }
    for (const [x, z] of [[41, -26], [-41, 20], [41, -222]]) { can(q, x, 0.5, z, 1.1, 2.8, paint('#3aa8a0'), 10); can(q, x, 3.3, z, 1.2, 0.3, paint('#fff3dc'), 10, 0.8) }
  })
  for (const [x, z] of [[-44, 40], [-44, -52], [-44, -206]]) s.wall(x, z, 3.8, 3.8, 9)
  yield

  // ---------- everything else ----------
  yield
  yield* halfPast(s, around, near, bar_, signs)
  yield
  yield* lateMile(s, around, mile, rooms, signs, live)
  yield
  yield* august(s, around, fair, signs, live)
  yield
  yield* pit(s, around, show, signs, live)
  yield
  yield* backstage(s, around, show, signs, live)
  yield
  yield* edges(s, around, show, fair, signs)
  yield
  skyline(far)
  yield

  // ---------- who is about ----------
  const people = crowd(s, live, { seed: 9 })
  const y = 0.5
  people.walk([[-48, y, 50], [-48, y, -90], [-54, y, -90], [-54, y, 50]], 9); people.walk([[48, y, 50], [48, y, -70], [54, y, -70], [54, y, 50]], 9)
  people.walk([[-46, y, -156], [-46, y, -262], [-20, 0, -290], [-52, y, -262], [-52, y, -156]], 6); people.walk([[50, y, -122], [50, y, -262], [24, 0, -290], [56, y, -262], [56, y, -122]], 6)
  people.walk([[-70, 0, -112], [-330, 0, -112], [-330, 0, -118], [-70, 0, -118]], 12); people.walk([[-70, 0, -134], [-330, 0, -134], [-330, 0, -128], [-70, 0, -128]], 12)
  yield
  // over the line and back, all day, since they can
  people.walk([[-58, 0, -84], [-30, 0, -84], [36, 0, -84], [120, 0, -88], [240, 0, -88], [300, 0, -90], [300, 0, -104], [240, 0, -104], [120, 0, -108], [36, 0, -88], [-30, 0, -80]], 15); people.walk([[-36, 0, -10], [40, 0, -10], [40, 0, -13], [-36, 0, -13]], 5); people.walk([[-36, 0, -168], [40, 0, -168], [40, 0, -171], [-36, 0, -171]], 4)
  people.walk([[280, 0, 90], [280, 0, -150], [296, 0, -150], [296, 0, 20], [288, 0, 90]], 10); people.walk([[342, 0, 86], [342, 0, -140], [330, 0, -100], [336, 0, 20]], 6)
  people.walk([[412, 6, -88], [628, 6, -88], [628, 6, -104], [412, 6, -104]], 8)
  yield
  // around the Pit under the seats, behind the stage, and back and forth over the lot
  for (const k of [-1, 1]) people.walk([[k * 158, 0, -268], [k * 160, 0, -404], [k * 152, 0, -446], [k * 156, 0, -404], [k * 153, 0, -268]], 9)
  people.walk([[-120, 0, -462], [-60, 0, -500], [60, 0, -500], [120, 0, -462], [60, 0, -503], [-60, 0, -503]], 5); people.walk([[-6, 0, 100], [-60, 0, 124], [-130, 0, 128], [-60, 0, 130], [0, 0, 126], [70, 0, 130], [140, 0, 140], [70, 0, 126], [8, 0, 104]], 9); people.walk([[-120, 0, 164], [0, 0, 160], [120, 0, 168], [0, 0, 166]], 6)
  yield
  // queues, for things that ended. They fold back and forth, and nobody minds
  for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) people.stand(SIDE + 35 + k * 4.8, 0.6, -39 + i * 14 + (roll() - 0.5), i % 2 ? WEST : EAST)
  for (const [x, z, a] of [[-100, -106, 0], [-128, -110, Math.PI], [-168, -111, Math.PI], [-208, -112, Math.PI], [-246, -111, Math.PI], [-128, -134, 0], [-166, -136, 0], [-250, -134, 0], [-288, -135, 0], [-292, -109, Math.PI]] as const) { people.stand(x - 3, 0, z, a); people.stand(x + 2.6, 0, z + 1, a + 0.4) }
  for (let i = 0; i < 9; i++) people.stand(89 - (i % 3) * 3.4, 0, -103 + i * 1.9, EAST + (roll() - 0.5) * 0.4)
  for (const [x, z] of [[281, -20], [283, 16], [347, -36], [346, 2], [322, -196], [320, -190], [318, -202]]) people.stand(x, 0, z, x < 300 ? (x < 290 ? WEST : 0) : x > 340 ? EAST : EAST)
  for (let i = 0; i < 12; i++) people.stand(394 + roll() * 44, 0.1, -46 + roll() * 130, EAST - 0.6 + roll() * 1.2)
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; people.stand(662 + Math.sin(a) * 9.6, 6.8, -96 + Math.cos(a) * 9.6, a + 1.2) }
  for (const [x, z, a] of [[-19, -45 - 96, 0], [-3, -137, 0], [11, -110, 2], [16, -128, 4]] as const) people.stand(x, 0.3, z, a, 4.6)
  yield

  // cars that turn on their lights in the middle of the road, and off again
  const colors: [string, boolean][] = [['#ffc23a', true], ['#e0523f', false], ['#5fc4c0', false], ['#ffc23a', true], ['#f4ecdc', false], ['#8f7be0', false]]
  // around both sides, but never where somebody arrives
  const way = loop([[-28, 0, 44], [-28, 0, -50], [-34, 0, -90], [-34, 0, -166], [-27, 0, -200], [-24, 0, -236], [0, 0, -244], [24, 0, -236], [27, 0, -200], [34, 0, -166], [34, 0, -90], [28, 0, -50], [28, 0, 44], [18, 0, 53], [-18, 0, 53]], 0.2)
  const cars = colors.map(([c, taxi], i) => ({ i: live.add(posed(car(c, taxi))), at: (i / colors.length) * way.long, going: 1 }))
  s.turns.push((dt) => { for (const c of cars) { const o = way.at(c.at); const [dx, dz] = [s.me.x - o.x, s.me.z - o.z]; const ahead = -dx * Math.sin(o.yaw) - dz * Math.cos(o.yaw); const mine = ahead > -8 && ahead < 26 && Math.abs(dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw)) < 6; c.going += ((mine ? 0 : 1) - c.going) * Math.min(1, dt * 3); c.at += 17 * c.going * dt; live.set(c.i, o.x, 0.15, o.z, o.yaw) } })
  yield
  // and what flies: over the roofs, and through every hour there is
  const air = [loop([[-300, 120, -60], [-60, 104, -80], [120, 130, -110], [330, 150, -60], [420, 170, -260], [140, 190, -380], [-140, 170, -330], [-330, 140, -220]], 0.6), loop([[-160, 150, 60], [0, 126, 20], [180, 140, 40], [260, 180, -140], [90, 210, -250], [-90, 200, -230], [-240, 170, -90]], 0.6)]
  const flyer = (c: string) => posed((q) => { const a = paint(c); q.add(new T.SphereGeometry(4, 14, 8).scale(1, 0.32, 1).translate(0, 0, 0), a, 30); q.add(new T.SphereGeometry(1.9, 12, 7).translate(0, 1.2, 0), paint('#a8e8f0'), 60); for (let i = 0; i < 8; i++) { const t = (i / 8) * 6.283; orb(q, Math.cos(t) * 3.3, -0.6, Math.sin(t) * 3.3, 0.34, glow('#ffe45c'), 6) } })
  const flyers = ['#e0523f', '#3aa8a0', '#8f7be0', '#ffc23a', '#5f9ad8', '#e8637a', '#7ab84f', '#f4ecdc'].map((c, i) => ({ i: live.add(flyer(c)), way: air[i % 2], at: i * 170 }))
  yield
  // a balloon that has come loose from some opening day, and advertises it
  const blimp = live.add(posed((q) => { q.add(new T.SphereGeometry(1, 20, 12).scale(13, 13, 36).translate(0, 0, 0), made('checker', '#ff8a6a', { size: 5 }), 30); for (const k of [0, 1, 2, 3]) { const [a, b] = [Math.cos(k * 1.5708), Math.sin(k * 1.5708)]; poly(q, [[a * 6, b * 6, 24], [a * 17, b * 17, 36], [a * 17, b * 17, 42], [a * 4, b * 4, 34]], paint('#fff3dc')) } box(q, -3, -17, -9, 6, 4.4, 16, paint('#fff3dc')); for (let i = 0; i < 4; i++) for (const k of [-3.1, 3.1]) orb(q, k, -14.6, -6 + i * 3.6, 0.9, glow('#ffe9a8'), 7) }))
  const slow = loop([[-380, 236, 40], [-120, 250, -20], [140, 240, -30], [420, 230, -70], [540, 250, -280], [150, 270, -560], [-250, 260, -480], [-460, 240, -200]], 0.6)
  s.turns.push((dt, t) => { for (const f of flyers) { f.at += dt * 42; const o = f.way.at(f.at); live.set(f.i, o.x, o.y + Math.sin(t + f.i) * 2, o.z, o.yaw, 1, 0, o.pitch, Math.sin(t * 0.7 + f.i) * 0.2) } const b = slow.at(300 + t * 9); live.set(blimp, b.x, b.y + Math.sin(t * 0.4) * 3, b.z, b.yaw) })
  yield

  // ---------- and all of it, each district in one piece ----------
  yield
  ground.build(s.root, { dress, shadow: false }); near.build(s.root, { dress }); mile.build(s.root, { dress }); rooms.build(s.root, { dress }); bar_.build(s.root, { dress, near: [40, 110], strength: 0.62 }); fair.build(s.root, { dress }); show.build(s.root, { dress }); far.build(s.root, { dress, shadow: false, strength: 0.5 })
  yield
  letter(s.root, signs)
  atDistance(s, live)
  yield
  large(s, 'exo')
  yield* live.ready()
  live.build()
  yield* encores(s, around)
  // whoever has a name is lit by where they are as well, and only there if there is somebody to see it
  const copies = new Map<T.Material, T.Material>()
  for (const f of s.folk) dressAll(f.alien.root, copies)
}

/** Nine in the morning, and everybody is already here: a hall with a roof of glass, windows, and queues for them. */
function* lobby(p: Pile, rooms: Pile, signs: Sign[]): Steps {
  const [X, Z, D, W] = [SIDE, -19, 92, 110]
  const [stone, white, teal, coral, gold] = [made('ashlar', '#f4e6cc', { size: 2 }), paint('#fffaf0'), paint('#3aa8a0'), paint('#e0705a'), paint('#ffc23a')]
  const arches = (q: Solid, f: Solid, x: number, deep: number, clocks: boolean) => {
    for (let i = 0; i <= 5; i++) { const z = Z + W / 2 - 1.6 - i * 21.6; box(q, x, 0, z - 2, deep, 44, 4, stone); box(q, x - 0.6, 0, z - 2.6, deep + 1.2, 3, 5.2, coral); box(q, x - 0.6, 25, z - 2.6, deep + 1.2, 1.4, 5.2, white) }
    for (let i = 0; i < 5; i++) {
      const [a, b] = [Z + W / 2 - 3.6 - i * 21.6, Z + W / 2 - 21.2 - i * 21.6]
      const [m, r] = [(a + b) / 2, (a - b) / 2]
      const on = (k: number, by: number): Corner => { const t = (k / 14) * Math.PI; return [x, 26 + Math.sin(t) * by, m + Math.cos(t) * by] }
      for (let k = 0; k < 14; k++) { const [c, d] = [on(k, r), on(k + 1, r)]; q.triangles([c, d, [x, 44, d[2]], c, [x, 44, d[2]], [x, 44, c[2]]], stone); q.triangles([c, d, [x + deep, d[1], d[2]], c, [x + deep, d[1], d[2]], [x + deep, c[1], c[2]]], white) }
      q.line(...Array.from({ length: 15 }, (_, k) => on(k, r))); f.line(...Array.from({ length: 15 }, (_, k): Corner => { const c = on(k, r + 1.6); return [c[0] - 0.05, c[1], c[2]] }))
      for (let k = 2; k < 13; k += 2) { const c = on(k, r - 0.3); bar(q, [x + 1, 26, m], [x + 1, c[1], c[2]], 0.3, teal) } bar(q, [x + 1, 26, a], [x + 1, 26, b], 0.7, teal); box(q, x - 0.8, 36.2, m - 1.4, 1, 3, 2.8, coral)
      if (!clocks) continue
      q.add(new T.CylinderGeometry(3.4, 3.4, 0.6, 24).rotateZ(Math.PI / 2).translate(x - 0.4, 49, m), white, 40)
      for (const [t, l] of [[0, 2.6], [-Math.PI / 2, 1.8]]) bar(q, [x - 0.8, 49, m], [x - 0.8, 49 + Math.cos(t) * l, m - Math.sin(t) * l], 0.4, paint('#4a4668'))
    }
  }
  p.put((q, f) => {
    arches(q, f, X, 3.6, true)
    box(q, X - 1, 44, Z - W / 2, 5.6, 10.4, W, stone, true, white); box(q, X - 1.8, 54.4, Z - W / 2 - 0.8, 7.2, 1.6, W + 1.6, white); box(q, X - 1.8, 43.2, Z - W / 2, 7, 1.4, W, white)
    for (const z of [Z - W / 2, Z + W / 2 - 2.4]) { box(q, X + 3, 0, z, D - 3, 48, 2.4, stone, true, white) }
    box(q, X + D - 2.4, 0, Z - W / 2, 2.4, 48, W, stone, true, white)
    // the roof: ribs and glass, and nobody has ever cleaned the top
    const rib = (t: number, r = 0): Corner[] => Array.from({ length: 15 }, (_, k): Corner => { const a = (k / 14) * Math.PI; return [X + 3 + (1 - Math.cos(a)) * (D - 6) * 0.5, 46 + r + Math.sin(a) * 25, t] })
    const glass = pane(0.86)
    for (let i = 0; i < 10; i++) { const [a, b] = [rib(Z - W / 2 + i * 11), rib(Z - W / 2 + (i + 1) * 11)]; for (let k = 0; k < 14; k++) if (k % 2 || (i + k) % 4) q.triangles([a[k], a[k + 1], b[k + 1], a[k], b[k + 1], b[k]], k % 7 === 3 ? white : glass); for (let k = 0; k < 14; k++) bar(q, a[k], a[k + 1], 1, teal); f.line(a[4], b[4]); q.line(a[7], b[7]) }
    for (const t of [Z - W / 2, Z + W / 2]) { const r = rib(t); poly(q, r, glass); for (let k = 0; k < 14; k++) bar(q, r[k], r[k + 1], 1.2, teal); for (let k = 2; k < 14; k += 2) bar(q, r[k], [r[k][0], 46, t], 0.5, teal) }
  })
  signs.push({ text: 'THE LOBBY', high: 7, ink: '#1f8f8a', at: [X - 2, 60.6, Z], turn: EAST, most: 50 })
  rooms.put((q, f) => {
    q.flat([[X, Z + W / 2], [X + D, Z + W / 2], [X + D, Z - W / 2], [X, Z - W / 2]], () => 0.6, made('checker', '#ead9bf', { size: 2 })); box(q, X, 0, Z - W / 2, D, 0.58, W, white)
    // windows, with somebody behind three of them
    box(q, X + 73, 0.6, -56, 6, 4, 74, coral, true, white); box(q, X + 73.4, 14, -56, 5, 4.4, 74, teal, true, white)
    for (let i = 0; i <= 6; i++) box(q, X + 73.6, 4.6, -56 + (i * 74) / 6 - 0.4, 4.6, 9.4, 0.8, white)
    for (let i = 0; i < 6; i++) if (i % 2) { box(q, X + 75, 4.6, -56 + (i * 74) / 6 + 0.6, 0.3, 9.4, 11, paint(i === 1 ? '#fbdc8f' : '#d0e8e0')) }
    // ropes that say where one stands
    for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { const [x, z] = [X + 33 + k * 6.8, -46 + i * 14]; can(q, x, 0.6, z, 0.6, 0.3, gold, 9); can(q, x, 0.9, z, 0.16, 3, gold, 6); orb(q, x, 4, z, 0.3, gold, 6); if (k < 5) for (let n = 0; n < 6; n++) bar(q, [x + n * 1.133, 3.6 - Math.sin((n / 6) * Math.PI) * 0.8, z], [x + (n + 1) * 1.133, 3.6 - Math.sin(((n + 1) / 6) * Math.PI) * 0.8, z], 0.2, coral) }
    // the board. It knows about everything that is over
    box(q, X + 71, 21, -52, 1.4, 17, 66, paint('#2f3a58')); for (let i = 0; i < 7; i++) f.line([X + 70.9, 22.6 + i * 2.2, -51], [X + 70.9, 22.6 + i * 2.2, 13]); for (const z of [-40, 2]) bar(q, [X + 72, 38, z], [X + 72, 60, z], 0.4, teal)
    // a desk to ask at, and cases that came without anybody
    can(q, X + 20, 0.6, 24, 4.6, 3.8, teal, 20); can(q, X + 20, 4.4, 24, 5, 0.4, white, 20); q.add(new T.SphereGeometry(2, 16, 10).translate(X + 20, 9, 24), white, 60); can(q, X + 20, 4.8, 24, 0.4, 2.6, teal, 8)
    const roll = dice(61)
    for (let i = 0; i < 16; i++) { const [x, z, h] = [X + 12 + (i % 4) * 3.6, -62 + Math.floor(i / 4) * 3.2, 2 + roll() * 2]; box(q, x, 0.6, z, 2.6, h, 1.3, paint(['#e0705a', '#3aa8a0', '#ffc23a', '#8f7be0', '#a8683a'][i % 5])); bar(q, [x + 0.8, h + 1, z + 0.6], [x + 1.8, h + 1, z + 0.6], 0.2, paint('#4a4668')) }
    for (const x of [X + 14, X + 26]) for (const z of [-6, 6]) { box(q, x - 4, 1.6, z - 1, 8, 0.4, 2, coral); for (const u of [-3.4, 3]) box(q, x + u, 0.6, z - 0.8, 0.4, 1, 1.6, paint('#8a9ab0')) }
    // banners down from the ribs
    for (let i = 0; i < 5; i++) { const z = 24 - i * 21.6; const c = [coral, gold, teal][i % 3]; poly(q, [[X + 40, 58, z - 3], [X + 40, 58, z + 3], [X + 40, 40, z + 3], [X + 40, 37, z], [X + 40, 40, z - 3]], c); q.add(new T.TorusGeometry(1.8, 0.3, 5, 14).rotateY(Math.PI / 2).translate(X + 39.8, 50, z), white, 60) }
  })
  const BOARD = ['SAIL AWAY, SEASON 9 …… BOARDING', 'THE NINETIES …… DELAYED (THEY ARE BACK)', 'YOUR BUS …… LEFT WITHOUT YOU', 'A TOWN CALLED LINDEN …… ARRIVED, ALL OF IT', 'THE OTHER SOCK …… LANDED', 'MONDAY …… CANCELLED']
  BOARD.forEach((text, i) => signs.push({ text, high: 1.9, ink: i % 2 ? '#ffe9a8' : '#a8f0e0', at: [X + 70.8, 35.9 - i * 2.2 - 0.2, -19], turn: EAST, most: 60 }))
  ;['ENDINGS', 'REFUNDS', 'EVERYTHING ELSE'].forEach((text, i) => signs.push({ text, high: 2.4, ink: '#fffaf0', at: [X + 73.2, 16.2, -44 + i * 24.6], turn: EAST, most: 18 }))
  signs.push({ text: 'Welcome. You are early, late, or both', high: 1.6, ink: '#6a5648', hand: true, at: [X - 0.4, 40.6, Z], turn: EAST, most: 13 })
  market(p)
}
/** The café fronts of First Street, and the market that has just put up its boxes. */
function market(p: Pile) {
  const fruit = ['#e0523f', '#ffc23a', '#7ab84f', '#f08a4a', '#8f5fb0'].map(paint)
  for (const [x, z, k] of [[122, -82, 0], [140, -82, 1], [206, -110, 2], [234, -83, 3]] as const) p.put((q) => {
    box(q, -6, 0, -1.6, 12, 2.4, 3.2, paint('#a8744f')); for (let i = 0; i < 4; i++) { box(q, -5.8 + i * 3, 2.4, -1.5, 2.6, 0.9, 3, paint('#c98a5a')); for (let n = 0; n < 7; n++) orb(q, -5.2 + i * 3 + (n % 3) * 0.7, 3.4 + (n > 5 ? 0.4 : 0), -0.9 + Math.floor(n / 3) * 0.8, 0.44, fruit[(i + k) % 5], 6) }
    for (const u of [-6, 6]) bar(q, [u, 0, -1.6], [u, 9, -1.6], 0.3, paint('#8a9ab0')); for (let i = 0; i < 8; i++) poly(q, [[-6.6 + i * 1.65, 9.4, -2], [-4.95 + i * 1.65, 9.4, -2], [-4.95 + i * 1.65, 8, 3.6], [-6.6 + i * 1.65, 8, 3.6]], i % 2 ? paint('#fffaf0') : fruit[k], false); q.line([-6.6, 9.4, -2], [6.6, 9.4, -2], [6.6, 8, 3.6], [-6.6, 8, 3.6], [-6.6, 9.4, -2])
  }, x, 0.1, z, z > -90 ? Math.PI : 0)
}
/** The rest of the city: too far to walk to, and it doesn't stop. */
function skyline(p: Pile) {
  const roll = dice(303)
  const put = (x: number, z: number, h: number, looks: Look[], n: number) => { const [w, d] = [34 + roll() * 34, 34 + roll() * 30]; p.put(tower(w, d, h, looks[n % looks.length], n, n), x, 0, z, (Math.floor(roll() * 3) - 1) * 0.12) }
  let n = 0
  // midnight goes on to the left of the Mile, and behind the houses on its north side
  for (let i = 0; i < 30; i++) { const [a, r] = [(i % 15) / 15, 1 + Math.floor(i / 15)]; const x = -150 - a * 460 - (r - 1) * 40; const z = i % 2 ? -260 - roll() * 60 - r * 60 : 40 + roll() * 70 + r * 40; if (x > (z < 0 ? -262 : -204)) continue; put(x, z, 130 + roll() * 210 + r * 40, LATE, n++) }
  for (let i = 0; i < 9; i++) put(-480 - (i % 3) * 70, -250 + i * 34, 180 + roll() * 220, LATE, n++)
  // the morning has the taller ones, since somebody could see what they were doing
  for (const [x, z, w, h] of [[188, 4, 62, 210], [187, 62, 56, 250], [192, 120, 52, 180], [191, 176, 56, 290], [193, 236, 60, 220], [162, -196, 66, 230]]) p.put(tower(w, w - 8, h, MORNING[n % 4], n, n++), x, 0, z)
  // and everything lower in between, in blocks, so that from above it is a city as well
  for (let i = -15; i <= 6; i++) for (let j = -17; j <= 10; j++) {
    const [x, z] = [i * 62 + 31, j * 62 - 60]
    const far_ = Math.hypot(x, z + 130)
    if (x > 216 && z > -560) continue
    if (far_ > 900 || within(CITY, [x, z]) || beyond(CITY, x, z) < 36) continue
    p.put((q) => box(q, -25, 0.5, -25, 50, 0.7, 50, paint('#c4bcc8'), false), x, 0, z)
    const many = far_ > 620 ? 1 : 1 + Math.floor(roll() * 2)
    for (let k = 0; k < many; k++) { const w = many > 1 ? 20 : 34 + roll() * 10; p.put(tower(w, 30 + roll() * 12, 26 + roll() * 46, (x < 0 ? LATE : MORNING)[n % 3], n * 3, (n * 4) % 24 + (n % 2) * 3), x + (many > 1 ? (k - 0.5) * 24 : 0), 1, z); n++ }
  }
  // behind the stage, and beyond what is stacked up behind it
  for (let i = 0; i < 26; i++) { const a = -1.25 + (i / 25) * 2.5; const r = 640 + (i % 3) * 120; put(Math.sin(a) * r, -330 - Math.cos(a) * r * 0.8, 150 + ((i * 7) % 5) * 55 + roll() * 60, [...LATE, MORNING[1]], n++) }
  for (let i = 0; i < 18; i++) { const a = -1.4 + (i / 17) * 2.5; const r = 420 + (i % 2) * 130; if (Math.sin(a) * r > 210) continue; put(Math.sin(a) * r, 120 + Math.cos(a) * r, 120 + roll() * 170, [LATE[0], LATE[1], MORNING[0]], n++) }
}
