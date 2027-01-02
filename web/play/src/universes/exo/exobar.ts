/**
 * The Half Past, on Exo: the bar that stands on the line between midnight and nine in the morning. One half of it is always about to
 * close and the other isn't open yet, so nobody has ever been asked to leave. Sooner or later everybody turns up in here.
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { backBar, barLamp, booth, counter, type Decor, easel, highTable, jukebox, lowTable, type Pen, penAt, poolTable, slate, stage, stool, strings } from '@/scene/homes/barroom'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar } from '@/scene/space/surface'
import { type Around, buy, pick, type Stage } from '@/game/places/towns'
import { can, front, hoop, type Look, orb, tube } from '@/scene/kit/exoparts'
import { glow, LINE, pane } from '@/scene/kit/hours'
import { box, type Draw, frame, paint, type Pile, poly, say, type Sign } from '@/scene/kit/kit'
import type { Steps } from '@/engine/render/warm'

const [W, D, Z, HIGH] = [LINE.bar.x, LINE.bar.d, LINE.bar.z, LINE.bar.high]
/** The clock tower on top of it. */
export const CLOCK = { z: Z - 34, half: 9, from: 38, to: 118, face: 104 }
const STONE: Look = { wall: '#e9d9bf', trim: '#fff6e4', base: '#b8694f', metal: '#6a6478', accent: '#2f9a93' }
const NIGHT: Decor = { wood: '#7a3b34', dark: '#33182a', top: '#d08a4a', seat: '#b32c52', metal: '#e8b85c', glow: '#ff7ac8' }
const DAY: Decor = { wood: '#b9774a', dark: '#6a4334', top: '#efc48a', seat: '#2f9a93', metal: '#e8c878', glow: '#ffe2a0' }

/** From outside: a corner house that is all corner, with glass where others have walls. */
const outside: Draw = (q, f) => {
  const [stone, trim, base, dark] = [made('ashlar', STONE.wall, { size: 1.5 }), paint(STONE.trim), made('tile', '#8d3f3a', { size: 2 }), paint('#4a3340')]
  const post = (x: number, z: number, w: number, d: number) => { box(q, x - w / 2, 0, z - d / 2, w, 3, d, base); box(q, x - w / 2, 3, z - d / 2, w, HIGH - 2, d, stone); box(q, x - w / 2 - 0.3, HIGH - 0.4, z - d / 2 - 0.3, w + 0.6, 1.4, d + 0.6, trim) }
  // the front and the sides are posts, and between them nothing that one can't look through
  for (const x of [-26.6, -15.5, -5.4, 5.4, 15.5, 26.6]) post(x, Z - 1.4, 2.8, 2.8)
  for (const k of [-1, 1]) for (const z of [-14.5, -27.5, -40.5, -53.5, -62.6]) post(k * 26.6, Z + z, 2.8, 2.8)
  box(q, -W, 0, Z - D, W * 2, HIGH + 1, 1.2, stone)
  const pale = paint('#a8dbe0')
  for (const [a, b] of [[-25.2, -16.9], [-14.1, -6.8], [6.8, 14.1], [16.9, 25.2]]) { box(q, a, 0, Z - 1.8, b - a, 2.6, 0.8, base); for (const y of [2.6, 13.4]) box(q, a, y, Z - 1.9, b - a, 0.4, 1, dark); for (let i = 1; i < 3; i++) bar(q, [a + ((b - a) * i) / 3, 2.6, Z - 1.4], [a + ((b - a) * i) / 3, 13.4, Z - 1.4], 0.22, dark); frame(q, a, 2.6, Z - 1.4, b - a, 10.8); for (const u of [0.2, 0.7]) poly(q, [[a + (b - a) * u, 3.4, Z - 1.5], [a + (b - a) * u + 0.5, 3.4, Z - 1.5], [a + (b - a) * u + 2, 8, Z - 1.5], [a + (b - a) * u + 1.5, 8, Z - 1.5]], pale, false) }
  for (const k of [-1, 1]) for (const [a, b] of [[-26.1, -15.9], [-39.1, -28.9], [-52.1, -41.9]]) { box(q, k * 26.6 - 0.4, 0, Z + a, 0.8, 2.6, b - a, base); for (const y of [2.6, 13.4]) box(q, k * 26.6 - 0.5, y, Z + a, 1, 0.4, b - a, dark); bar(q, [k * 26.6, 2.6, Z + (a + b) / 2], [k * 26.6, 13.4, Z + (a + b) / 2], 0.22, dark); q.line([k * 26.9, 2.6, Z + a], [k * 26.9, 13.4, Z + a], [k * 26.9, 13.4, Z + b], [k * 26.9, 2.6, Z + b]) }
  // over the glass: a band to write on, and awnings on the side where the sun gets in
  box(q, -W - 0.6, 14.4, Z - 2.4, W * 2 + 1.2, 4.2, 3.2, paint('#33283c')); box(q, -W - 1, 18.6, Z - 2.6, W * 2 + 2, 0.7, 3.9, trim)
  for (const k of [-1, 1]) { box(q, k * W - 0.8, 14.4, Z - D, 1.6, 4.2, D, paint('#33283c')); box(q, k * W - 1.2, 18.6, Z - D, 2.4, 0.7, D, trim) }
  const [red, white] = ['#2f9a93', '#fff3dc'].map(paint)
  for (const [a, b] of [[-26, -16], [-39, -29], [-52, -42]]) for (let i = 0; i < 6; i++) { const [u, v] = [Z + a + ((b - a) * i) / 6, Z + a + ((b - a) * (i + 1)) / 6]; const c = i % 2 ? white : red; poly(q, [[W, 14, u], [W, 14, v], [W + 7, 11, v], [W + 7, 11, u]], c, false); poly(q, [[W + 7, 11, u], [W + 7, 11, v], [W + 7, 10, v], [W + 7, 9.6, (u + v) / 2], [W + 7, 10, u]], c, false); q.line([W + 7, 11, u], [W + 7, 11, v]) }
  for (let i = 0; i < 12; i++) { const [u, v] = [6.8 + (i * 18.4) / 12, 6.8 + ((i + 1) * 18.4) / 12]; const c = i % 2 ? white : red; poly(q, [[u, 14, Z + 0.4], [v, 14, Z + 0.4], [v, 11.6, Z + 6], [u, 11.6, Z + 6]], c, false); poly(q, [[u, 11.6, Z + 6], [v, 11.6, Z + 6], [v, 10.8, Z + 6], [(u + v) / 2, 10.4, Z + 6], [u, 10.8, Z + 6]], c, false) }
  // tubes on the side that is about to close
  for (const [y, c] of [[13.2, '#ff4fa0'], [14, '#4fe6ff']] as const) { tube(q, [[-6.8, y, Z + 0.6], [-W - 0.9, y, Z + 0.6], [-W - 0.9, y, Z - D + 1]], c, 0.3) }
  hoop(q, -20.6, 25, Z + 1.7, 3.2, '#ffd84a', 0.4, 0.08, 0.72); hoop(q, -19.1, 26, Z + 1.7, 2.3, '#ffd84a', 0.4, 0.04, 0.78)
  // a cup on the other side, that steams
  can(q, 19.8, 22.6, Z + 2.2, 2.2, 3.6, paint('#fffaf0'), 16, 2.6); q.add(new T.TorusGeometry(1.2, 0.34, 6, 14).translate(22.8, 24.6, Z + 2.2), paint('#fffaf0'), 60); can(q, 19.8, 22, Z + 2.2, 3.4, 0.5, paint('#2f9a93'), 16); for (const k of [-1, 0, 1]) f.line(...Array.from({ length: 9 }, (_, i): Corner => [19.8 + k * 1.2 + Math.sin(i * 0.9 + k) * 0.4, 26.8 + i * 0.5, Z + 2.2]))
  // the floor above, where nobody has ever seen a light go off
  box(q, -W, HIGH + 0.9, Z - D, W * 2, 17, D, stone, true, trim); box(q, -W - 0.8, 36.4, Z - D - 0.8, W * 2 + 1.6, 1.6, D + 1.6, trim)
}
/** Its two clocks are both right. */
const clock: Draw = (q, f) => {
  const [stone, trim, teal, dark] = [made('ashlar', STONE.wall, { size: 2 }), paint(STONE.trim), made('scales', '#2f9a93', { size: 2 }), paint('#2a2136')]
  const { half: h, from, to, z, face } = CLOCK
  box(q, -h - 2, from, z - h - 2, h * 2 + 4, 6, h * 2 + 4, stone, true, trim); box(q, -h, from + 6, z - h, h * 2, to - from - 6, h * 2, stone)
  for (const y of [60, 74, 88]) box(q, -h - 0.7, y, z - h - 0.7, h * 2 + 1.4, 1.2, h * 2 + 1.4, trim)
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(q, a * h - 1, from + 6, z + b * h - 1, 2, to - from - 6, 2, trim)
  for (let t = 0; t < 4; t++) for (const y of [48, 63, 77]) { const m = (u: number, v: number, o: number): Corner => { const a = (t * Math.PI) / 2; return [u * Math.cos(a) + (h + o) * Math.sin(a), v, z - u * Math.sin(a) + (h + o) * Math.cos(a)] }; const p = [m(-1.8, y, 0.1), m(1.8, y, 0.1), m(1.8, y + 6, 0.1), ...[1, 2, 3, 4].map((i) => m(1.8 * Math.cos((i / 5) * Math.PI), y + 6 + 1.8 * Math.sin((i / 5) * Math.PI), 0.1)), m(-1.8, y + 6, 0.1)]; poly(q, p, pane(0.2 + ((t * 7 + y) % 10) / 14)) }
  for (let t = 0; t < 4; t++) {
    const a = (t * Math.PI) / 2
    const m = (r: number, by: number, o: number): Corner => { const [u, v] = [Math.sin(by) * r, Math.cos(by) * r]; return [u * Math.cos(a) + (h + o) * Math.sin(a), face + v, z - u * Math.sin(a) + (h + o) * Math.cos(a)] }
    const round = (r: number, o: number, c: T.Color) => { const p = Array.from({ length: 40 }, (_, i) => m(r, (i / 40) * Math.PI * 2, o)); poly(q, p, c) }
    round(8.8, 0.4, trim); round(7.8, 0.7, glow('#fff4d2'))
    for (let i = 0; i < 12; i++) bar(q, m(i % 3 ? 6.8 : 6.1, (i / 12) * Math.PI * 2, 0.9), m(7.4, (i / 12) * Math.PI * 2, 0.9), i % 3 ? 0.3 : 0.6, dark)
    f.line(...Array.from({ length: 41 }, (_, i) => m(5.6, (i / 40) * Math.PI * 2, 0.75)))
    // twelve, and nine
    for (const [by, long, c, thick] of [[0, 6.4, '#d8348a', 0.7], [0.03, 4.2, '#d8348a', 0.9], [0, 6, '#1f8f8a', 0.4], [-Math.PI / 2, 4.6, '#1f8f8a', 0.9]] as const) bar(q, m(-1, by, 1.1), m(long, by, 1.1), thick, paint(c))
  }
  box(q, -h - 1.6, to, z - h - 1.6, h * 2 + 3.2, 2, h * 2 + 3.2, trim)
  q.finish('scales', { size: 2 }); const top: Corner = [0, to + 26, z]; const c4 = ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([a, b]): Corner => [a * (h + 1.6), to + 2, z + b * (h + 1.6)]); c4.forEach((a, i) => poly(q, [a, c4[(i + 1) % 4], top], teal)); q.finish()
  bar(q, [0, to + 24, z], [0, to + 38, z], 0.6, paint('#e8b85c')); orb(q, 0, to + 38, z, 1.3, glow('#ffd84a'))
}
/** In there. u and v are feet from the middle of the world, since it is the middle of the world. */
const inside: Draw = (s: Solid) => {
  const k = easel(s)
  const at = (x: number, z: number, turn = 0): Pen => penAt(k, x, z, turn, 0.3)
  const [dark, pale] = [made('planks', '#7d4a3a', { wear: 1, turn: 90 }), made('planks', '#c9905a', { wear: 1, turn: 90 })]
  s.flat([[-W + 1, Z - 1], [0, Z - 1], [0, Z - D + 1], [-W + 1, Z - D + 1]], () => 0.3, dark); s.flat([[0, Z - 1], [W - 1, Z - 1], [W - 1, Z - D + 1], [0, Z - D + 1]], () => 0.3, pale)
  bar(s, [0, 0.31, Z - 0.4], [0, 0.31, Z - D + 14], 0.3, paint('#ffd45c'))
  // the ceiling: tin on one side, and boards on the other
  s.flat([[-W + 1, Z - 1], [0, Z - 1], [0, Z - D + 1], [-W + 1, Z - D + 1]], () => 17.4, made('checker', '#5a2f44', { size: 1 }), true); s.flat([[0, Z - 1], [W - 1, Z - 1], [W - 1, Z - D + 1], [0, Z - D + 1]], () => 17.4, made('planks', '#f3e4c8'), true)
  for (let z = Z - 9; z > Z - D + 6; z -= 13) box(s, -W + 1, 16.3, z - 0.6, W * 2 - 2, 1.1, 1.2, paint('#6a3a34'))
  // one counter for both. Halfway along it the coffee begins
  counter(at(-10.4, Z - 47), 20.4, 3.2, paint, NIGHT, { seed: 3, high: 3.8 }); counter(at(10.4, Z - 47), 20.4, 3.2, paint, DAY, { seed: 8, high: 3.8, bare: true })
  backBar(at(-10.6, Z - 59.6), 21, 12, 2.6, paint, NIGHT, { seed: 5, mirror: '#5f4a86' }); backBar(at(10.6, Z - 59.6), 21, 12, 2.6, paint, DAY, { seed: 9, mirror: '#bfe4e6' })
  const day = at(10.4, Z - 47)
  day.box(-6.5, -0.4, 3.4, 1.8, 3.8, 5.6, paint('#d95a43')); day.box(-6.5, -0.4, 3.6, 2, 5.6, 5.9, paint('#e8c878')); for (const u of [-7.4, -5.6]) day.can(u, 0.9, 0.24, 3.8, 4.3, paint('#fffaf0'), { sides: 8 })
  day.can(-1.6, 0.2, 1.1, 3.8, 4, paint('#fffaf0'), { sides: 14 }); day.can(-1.6, 0.2, 1, 4, 5.2, paint('#cfeef2'), { sides: 14, top: 0.9 }); for (let i = 0; i < 4; i++) day.can(-2 + i * 0.3, (i % 2) * 0.4, 0.34, 4, 4.3, paint(i % 2 ? '#e8a24a' : '#d9608a'), { sides: 8 })
  for (let i = 0; i < 5; i++) { day.can(2.4 + i * 1.6, 0.4, 0.52, 3.8, 3.86, paint('#fffaf0'), { sides: 12 }); day.can(2.4 + i * 1.6, 0.4, 0.3, 3.86, 3.94, paint('#fff'), { sides: 9, rim: false }); day.can(2.44 + i * 1.6, 0.44, 0.13, 3.94, 4.04, paint('#ffc23a'), { sides: 7, rim: false }) }
  for (let i = 0; i < 6; i++) { stool(at(-18 + i * 3.1, Z - 43.4), paint, NIGHT); stool(at(2.6 + i * 3.1, Z - 43.4), paint, DAY) }
  barLamp(at(-10.4, Z - 46), 15, 10.4, 17, paint, { shade: '#8a2a55', glow: '#ffb56a' }); barLamp(at(10.4, Z - 46), 15, 10.4, 17, paint, { shade: '#2f9a93', glow: '#fff0c0' })
  // last call: booths, a table with balls on it, and something that plays
  for (const [i, z] of [-20.6, -30, -39.4].entries()) booth(at(-22, Z + z, -90), 8.8, 5.6, paint, NIGHT, { seed: i + 2, high: 5 })
  poolTable(at(-9.4, Z - 25, 90), 4.6, 8.8, paint, NIGHT, { cloth: '#3a4fb0', seed: 4 })
  barLamp(at(-9.4, Z - 25, 90), 6, 8.6, 17, paint, { shade: '#2f7f6a', glow: '#ffe2a0' })
  jukebox(at(-22.4, Z - 5.6, 180), 4.4, 2.6, paint, { high: 6.6 })
  highTable(at(-13, Z - 9.6), paint, NIGHT, { seed: 6 }); highTable(at(-6, Z - 13), paint, NIGHT, { seed: 7 })
  // too early: tables in the sun, and a stage that is still being swept
  for (const [i, [x, z]] of ([[8.4, -13], [8, -23.6], [9, -34], [17, -19.6], [17.4, -31]] as const).entries()) lowTable(at(x, Z + z, 20 + i * 47), paint, DAY, { seed: i + 11, up: i === 3 })
  stage(at(21, Z - 9, -90 + 180), 11, 8, 1.4, paint, DAY, { tall: 9, glow: ['#ffd45c', '#ff9a6a'] })
  slate(penAt(k, 23, Z - 60.9, 0, 0.3), paint, 5)
  for (const z of [-16, -29, -42]) strings(k, [-W + 2, 15.6, Z + z], [0, 15, Z + z], paint, { colors: ['#ff5fa8', '#ffd45c', '#57d8f0'] })
  for (const x of [6, 14, 22]) { bar(s, [x, 17, Z - 38], [x, 14, Z - 38], 0.1, paint('#6a6478')); s.add(new T.IcosahedronGeometry(1, 0).scale(1.2, 0.7, 1.2).translate(x, 13.6, Z - 38), paint('#5fae5a'), 20); for (let i = 0; i < 5; i++) bar(s, [x + Math.cos(i * 1.26), 13.6, Z - 38 + Math.sin(i * 1.26)], [x + Math.cos(i * 1.26) * 1.7, 11.6 - (i % 2), Z - 38 + Math.sin(i * 1.26) * 1.7], 0.14, paint('#7cc46a')) }
  // where the sun lies on the floor. It hasn't moved since they opened
  for (const z of [-15.9, -28.9, -41.9]) poly(s, [[25, 0.34, Z + z], [25, 0.34, Z + z - 9], [14, 0.34, Z + z - 12], [14, 0.34, Z + z - 3]], glow('#ffe6ae', 0.98), false)
  // pictures of everybody who said they would only have one
  const roll = dice(12)
  for (let i = 0; i < 16; i++) { const y = 6 + (i % 4) * 2.3; const z = Z - 47 - (i % 8 > 3 ? 4.4 : 1.6); const side = i < 8 ? -1 : 1; box(s, side * 25.6 - 0.1, y, z - 0.9, 0.3, 1.8, 1.8, paint('#3a2430')); box(s, side * (25.4) - 0.1, y + 0.2, z - 0.7, 0.3, 1.4, 1.4, paint(['#e8637a', '#5fc4c0', '#f2d36a', '#8f7be0'][Math.floor(roll() * 4)]), false) }
}

const REGULARS: [name: string, shape: Parameters<Stage['someone']>[1], skin: string, wear: string, x: number, z: number, face: number, lines: string[]][] = [
  ['Half, who keeps the bar', 'keeper', '#7ac8b8', '#3a2430', 0, Z - 53, Math.PI, ['On that side it is last call. On this side we aren’t open yet. So sit down', 'I have been about to close since before there were clocks', 'You look like somebody who came a long way for a sandwich']],
  ['Captain Lunch', 'block', '#ffb4a2', '#2f7f9a', -17.6, Z - 40.6, 0, ['I had breakfast over there, and then I came here for the night before', 'The plaza is fine. The plaza has no peanuts']],
  ['Dr. Mollusk', 'squid', '#7ad3c4', '#f2e6cf', -8.2, Z - 40.4, 0, ['I am a doctor. Of what is between me and the university', 'I have eight arms, and still only get served one at a time']],
  ['Untitled', 'stilt', '#fbf6e8', '#f1ead6', 10.4, Z - 40.6, 0, ['They finally colored in my drink. Look at it. Look at that', 'I am thinking of getting a face']],
  ['Marrow, on a day off', 'bowl', '#d7a05c', '#8a4a34', -19, Z - 30, 1.2, ['I pour tea for a living. In here somebody else has to', 'It is wet out there. On Twin Dunes they would frame it']],
  ['Wick, off duty', 'hood', '#e8a05c', '#46182a', -4.6, Z - 26, 1.4, ['I do nights. This half of the room is my idea of a holiday', 'Do not play against the one with the hat. There is a second one in it']],
  ['Dolores, for one coffee', 'waiter', '#c9a5e8', '#d95a43', 14.6, Z - 40.6, 0, ['Nobody here needs a refill. I can’t switch it off, though', 'At the Last Stop we also have a hole. This has more legroom']],
  ['A small robot', 'block', '#c9cdd8', '#5fb6d6', 12.4, Z - 24, 2.4, ['I ordered oil. They asked me if I wanted it sparkling', 'It is nine in the morning. It is always nine in the morning. I like it']],
  ['Fennel, between two songs', 'stilt', '#a8c97a', '#b0503a', 20.6, Z - 10, Math.PI / 2, ['This is a sound check. It has been one for nine years', 'I only know songs about places one can’t go back to. Any requests?']],
]
const LATE = ['Something that glows. It tastes of a street you once lived in', 'The last of the bottle. It has been the last of it all evening', 'It is blue, and it knows your name', 'Rum, says the label. The label has been wrong before']
const EARLY = ['Coffee. It is so early that it tastes of yesterday', 'Eggs, any style. They come in a style you hadn’t thought of', 'Juice of something round. The day may begin', 'Toast. Somebody has cut it into the shape of here']
const SHOTS = ['You hit the white one. It says ouch, and rolls off', 'Three of them go in. None of them was yours', 'The ball stops at the edge, looks down, and thinks better of it', 'Perfect shot. It lands in tomorrow’s game']
const RECORDS = ['It plays the song from that summer. Everybody in here had a different one', 'It plays rain. Outside, it joins in', 'It plays the B side of silence. Half the room hums along', 'It keeps your coin, and plays what it wants']

export function* halfPast(s: Stage, { sound }: Around, p: Pile, room: Pile, signs: Sign[]): Steps {
  p.put(outside).put(clock)
  room.put(inside)
  const rich = { from: 21, floors: 1, step: 14, win: [5, 9] as [number, number], gap: 9, style: 'arch' as const, look: STONE, rich: true }
  p.put(front({ ...rich, w: W * 2, seed: 71 }), 0, 0, Z); p.put(front({ ...rich, w: D, seed: 72 }), -W, 0, Z - D / 2, -Math.PI / 2); p.put(front({ ...rich, w: D, seed: 73 }), W, 0, Z - D / 2, Math.PI / 2); p.put(front({ ...rich, w: W * 2, seed: 74 }), 0, 0, Z - D, Math.PI)
  signs.push(
    { text: 'LAST CALL', high: 3.4, ink: '#ff6fb4', hand: true, at: [-15.5, 16.6, Z + 0.95], most: 20 }, { text: 'TOO EARLY', high: 2.8, ink: '#fff3dc', at: [15.5, 16.6, Z + 0.95], most: 18 },
    { text: 'THE HALF PAST', high: 3.6, ink: '#ffd84a', under: '#2a2136', at: [0, 40.4, Z - 22.7], most: 21 },
    ...[-1, 1].flatMap((k): Sign[] => [{ text: k < 0 ? 'THE HALF PAST' : 'BREAKFAST ALL DAY. IT IS ALWAYS THAT DAY', high: 2.2, ink: k < 0 ? '#4fe6ff' : '#fff3dc', at: [k * (W + 0.95), 16.6, Z - 32], turn: (k * Math.PI) / 2, most: 46 }]),
    { text: 'We close in five minutes', high: 1, ink: '#ff9ac8', hand: true, at: [-10, 13.1, Z - 57.4], most: 9 }, { text: 'We open in five minutes', high: 1, ink: '#2f7f7a', hand: true, at: [10, 13.1, Z - 57.4], most: 9 },
  )
  s.floors.push({ x: 0, z: Z - D / 2, w: W * 2, d: D, turn: 0, y: 0.3 })
  yield
  // posts and low walls all around, but for the doors: in front, and at the far end of both sides
  for (const k of [-1, 1]) { s.wall(k * 16, Z - 1.4, 23.6, 2.8, HIGH); s.wall(k * 26.6, Z - 21, 2.8, 42, HIGH); s.wall(k * 26.6, Z - 59.2, 2.8, 10.6, HIGH) }
  s.wall(0, Z - D + 1, W * 2, 2, HIGH)
  s.wall(0, Z - 47, 41.6, 3.6, 4.2); s.wall(0, Z - 59.6, 44, 3.4, 13)
  for (const z of [-20.6, -30, -39.4]) s.wall(-22, Z + z, 5.8, 8.6, 5)
  s.wall(-9.4, Z - 25, 9.6, 5.4, 3.4); s.wall(-22.4, Z - 5.6, 4.8, 3, 7); s.wall(21.4, Z - 9, 8.4, 11.4, 1.3)
  for (const [x, z] of [[8.4, -13], [8, -23.6], [9, -34], [17, -19.6], [17.4, -31], [-13, -9.6], [-6, -13]]) s.wall(x, Z + z, 2.6, 2.6, 3)
  s.wall(0, Z - D / 2, W * 2, D, 38, 0, 18.6)
  for (const k of [-1, 1]) s.act(k * 10, Z - 42.4, 7.5, k < 0 ? 'E: order whatever is left, $3' : 'E: order breakfast, $3', buy(3, () => { sound.pour(); say(pick(k < 0 ? LATE : EARLY)) }))
  s.act(-9.4, Z - 20, 5, 'E: take a shot', () => { sound.tock(1); s.later(0.5, () => sound.tock(0.5)); s.later(0.9, () => say(pick(SHOTS))) })
  s.act(-20.4, Z - 8.6, 5, 'E: a song for $1', buy(1, () => { sound.coin(); s.later(0.7, () => { sound.chime(false); say(pick(RECORDS)) }) }))
  s.act(0, Z - 30, 4, 'E: put one foot in tomorrow', () => { sound.step(false, true); say(pick(['Your left shoe is late. Your right shoe is early', 'It tickles, right down the middle', 'Half of you is awake now. It is not the half you hoped'])) })
  for (const [name, shape, skin, wear, x, z, face, lines] of REGULARS) s.someone(name, shape, skin, wear, x, z, 0, lines, face)
}

