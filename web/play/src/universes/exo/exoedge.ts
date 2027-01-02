/**
 * Where Allhours ends for whoever walks in it, and why: there is always something in the way that belongs there. Around the Pit it is an arena, around
 * Backstage a sky that somebody has painted, along the streets another house, and the summer ends at two heaps of rocks. The line itself is in
 * rules/places/allhours.ts, and what one sees past it is only the skyline.
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import type { Point } from '@/rules/home/plan'
import { BOWL, bowlAt, bowlHigh, CITY, FAIR, LOT } from '@/rules/places/allhours'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import type { Steps } from '@/engine/render/warm'
import { type Around, buy, pick, type Stage } from '@/game/places/towns'
import { bar } from '@/scene/space/surface'
import { can, house, type House, type Look, orb, shop } from '@/scene/kit/exoparts'
import { dress, glow, HOURS } from '@/scene/kit/hours'
import { box, type Draw, frame, paint, Pile, poly, say, sheet, type Sign } from '@/scene/kit/kit'

const [WEST, EAST] = [Math.PI / 2, -Math.PI / 2]
const LATE: Look[] = [
  { wall: '#8a7ab0', trim: '#d0c0e8', base: '#5a4a80', metal: '#6a6690', accent: '#ff7ac0' },
  { wall: '#b0705f', trim: '#e8c0a0', base: '#70444a', metal: '#5a5670', accent: '#4fe6ff', of: 'brick' },
]
const SEASIDE: Look[] = [
  { wall: '#fff0d8', trim: '#ffffff', base: '#3aa8a0', metal: '#8a9ab0', accent: '#e0523f' },
  { wall: '#ffc9a8', trim: '#fff6e8', base: '#d9604a', metal: '#8a9ab0', accent: '#3aa8a0', of: 'plaster' },
  { wall: '#a8dcd4', trim: '#ffffff', base: '#ffc23a', metal: '#8a9ab0', accent: '#e0705a' },
]
/** Something solid along a line of spots, thick feet of it. */
const solid = (s: Stage, line: Point[], high: number, thick: number) => { for (let i = 1; i < line.length; i++) { const [[a, b], [c, d]] = [line[i - 1], line[i]]; s.wall((a + c) / 2, (b + d) / 2, Math.hypot(c - a, d - b) + thick * 0.5, thick, high, (Math.atan2(d - b, c - a) * 180) / Math.PI) } }

export function* edges(s: Stage, { sound }: Around, p: Pile, fair: Pile, signs: Sign[]): Steps {
  s.bound(CITY, 'That is as far as it goes. The rest of the city is for looking at')
  yield* bowl(s, sound, p, signs)
  yield
  yield* rows(s, p, fair, signs)
  yield
  yield* lot(s, sound, p, signs)
  yield
  rocks(s, fair, signs)
}

/** The arena: a wall with stalls in it, nine rows of seats on top, and a roof over the last of them. */
function* bowl(s: Stage, sound: Around['sound'], p: Pile, signs: Sign[]): Steps {
  const [STRAIGHT, AROUND] = [7, 26]
  const us = [...Array.from({ length: STRAIGHT }, (_, i) => i / STRAIGHT), ...Array.from({ length: AROUND }, (_, i) => 1 + i / AROUND), ...Array.from({ length: STRAIGHT + 1 }, (_, i) => 2 + i / STRAIGHT)]
  const { base, rows: ROWS, row, up, first, deep } = BOWL
  const top = base + (ROWS - 1) * up
  const at = (u: number, out: number, y: number): Corner => { const [x, z] = bowlAt(u, out); return [x, y, z] }
  const wall = (q: Solid, a: number, b: number, out: number, y0: number, y1: number, c: T.Color, out1 = out) => q.triangles([at(a, out, y0), at(b, out, y0), at(b, out1, y1), at(a, out, y0), at(b, out1, y1), at(a, out1, y1)], c)
  p.put((q, f) => {
    const [stone, band, dark, back, rail] = [made('ashlar', '#9a8cc0', { size: 3 }), paint('#5f4f8f'), paint('#4a3f74'), paint('#6f60a0'), paint('#c8bfe8')]
    const seats = ['#d84a88', '#8f6fd8', '#4f9ad8'].map(paint)
    for (let i = 1; i < us.length; i++) {
      const [a, b] = [us[i - 1], us[i]]
      wall(q, a, b, 0, 0, 3, dark); wall(q, a, b, 0, 3, base - 3, stone); wall(q, a, b, -0.4, base - 3, base + 2.6, band); wall(q, a, b, -0.4, base + 2.6, base + 2.6, rail, 0.8); wall(q, a, b, 0.8, base + 2.6, base, band)
      q.line(at(a, -0.42, base + 2.6), at(b, -0.42, base + 2.6)); q.line(at(a, -0.42, base - 3), at(b, -0.42, base - 3)); q.line(at(a, 0, 0), at(a, 0, base - 3))
      // light runs around it, in the color of whoever is on
      wall(q, a, b, -0.6, base - 0.9, base + 0.9, glow(i % 2 ? '#ff4fa0' : '#4fe6ff', 0.9))
      wall(q, a, b, 0.8, base, base, paint('#857ab0'), first)
      for (let j = 0; j < ROWS; j++) {
        const [o, y] = [first + j * row, base + j * up]
        wall(q, a, b, o, y, y, j % 2 ? paint('#857ab0') : paint('#7a6fa6'), o + row)
        if (j < ROWS - 1) wall(q, a, b, o + row, y, y + up, dark)
        // one long bench in each row, with a gap where one goes up
        const color = seats[(i + (j >> 2)) % 3]
        const [c, d] = [a + (b - a) * 0.08, a + (b - a) * 0.92]
        wall(q, c, d, o + row * 0.55, y + 1.4, y + 1.4, color, o + row * 0.95); wall(q, c, d, o + row * 0.55, y, y + 1.4, color)
        f.line(at(c, o + row * 0.55, y + 1.42), at(d, o + row * 0.55, y + 1.42))
      }
      // what holds the roof, and the roof
      const end = first + ROWS * row
      wall(q, a, b, end, top, top + 24, back); wall(q, a, b, deep + 0.6, 0, top + 24, back)
      wall(q, a, b, deep + 2, top + 24, top + 31, i % 2 ? paint('#d84a68') : paint('#fff3dc'), 17); q.line(at(a, 17, top + 31), at(b, 17, top + 31))
      if (i % 2) { bar(q, at(a, end - 0.6, top), at(a, end - 0.6, top + 25), 1.1, rail); bar(q, at(a, end - 0.6, top + 12), at(a, 18, top + 30), 0.8, rail) }
      for (const k of [0.25, 0.75]) orb(q, ...at(a + (b - a) * k, 17, top + 30), 1.1, glow(['#ffd84a', '#ff7ac0', '#4fe6ff'][i % 3]), 7)
    }
    // both ends of it, as one sees them from the avenue
    for (const k of [-1, 1]) {
      const z = BOWL.from
      const side: Corner[] = [[0, 0], [0, base + 2.6], [first, base]].map(([o, y]): Corner => [k * (BOWL.x + o), y, z])
      for (let j = 0; j < ROWS; j++) { const y = base + j * up; side.push([k * (BOWL.x + first + j * row), y + 3, z], [k * (BOWL.x + first + (j + 1) * row), y + 3, z]) }
      side.push([k * (BOWL.x + deep), top + 24, z], [k * (BOWL.x + deep), 0, z])
      for (let j = 1; j < side.length - 1; j++) q.triangles([[k * (BOWL.x + deep), 0, z], side[j - 1], side[j]], stone); q.line(...side, side[0])
      for (let j = 0; j < 7; j++) bar(q, [k * (BOWL.x + 4 + j * 6), base + 3 + j * 4, z + 0.6], [k * (BOWL.x + 10 + j * 6), base + 7 + j * 4, z + 0.6], 0.6, glow('#ffd84a'))
    }
  })
  yield
  const line = us.map((u) => bowlAt(u, 2))
  solid(s, line, base - 0.4, 4)
  solid(s, us.map((u) => bowlAt(u, deep + 1)), top + 30, 2)
  for (const k of [-1, 1]) s.wall(k * (BOWL.x + deep / 2), BOWL.from + 1, deep, 2, top + 24)
  s.decks.push((x, z) => { const y = bowlHigh(x, z); return y === null ? [] : [y] })
  yield
  // stalls in the wall, on both sides. All of them have a queue, and none of them has what one wants
  const STALLS: [u: number, title: string, neon: string][] = [[0.16, 'MERCH OF THE OPENING ACT', '#ff4fa0'], [0.42, 'NACHOS, ETERNAL', '#ffd84a'], [0.68, 'EARPLUGS, USED ONCE', '#4fe6ff'], [0.93, 'LOST FRIENDS', '#7dffb0'], [2.07, 'FIRST AID (TAMBOURINES)', '#7dffb0'], [2.32, 'POSTERS OF TONIGHT', '#ff8a4a'], [2.58, 'A BETTER SEAT', '#ff4fa0'], [2.84, 'COATS OF STRANGERS', '#ffd84a']]
  for (const [u, title, neon] of STALLS) { const [x, z] = bowlAt(u, -0.2); const turn = x > 0 ? EAST : WEST; p.put(shop(30, neon, true), x, 0, z, turn); signs.push({ text: title, high: 2.6, ink: neon, at: [x - Math.sign(x) * 1.5, 13.2, z], turn, most: 27 }) }
  ;['SECTION 00:00', 'SECTION 03:00', 'BEHIND THE STAGE: HALF THE SONG', 'SECTION 09:00', 'SECTION 12:00'].forEach((text, i) => { const u = [0.55, 1.18, 1.5, 1.82, 2.45][i]; const [x, z] = bowlAt(u, first + ROWS * row - 3.4); const turn = Math.atan2(-x, BOWL.to - z || 1e-6); signs.push({ text, high: 4, ink: '#ffd84a', at: [x, top + 8, z], turn: u <= 1 ? EAST : u >= 2 ? WEST : turn, most: 46 }) })
  const [n1, n2] = [bowlAt(0.42, -6), bowlAt(2.58, -6)]
  s.act(...n1, 7, 'E: nachos for $6', buy(6, () => { sound.munch(); say(pick(['The tray doesn’t get any emptier. You begin to worry', 'The cheese is from the very first show. It has seen everything', 'You drop one. The crowd goes “ohhh”'])) }), 0)
  s.act(...n2, 7, 'E: ask for a better seat', () => { sound.beep(false); say(pick(['“This is the better one,” they say. “You should have seen the other”', 'They swap your ticket for the same ticket, and it feels better', 'There is one left, on the stage. Nobody has dared'])) }, 0)
  yield

  // behind the stage: how it all got here, and how it will never leave
  const roll = dice(77)
  const truck = (c: string): Draw => (q, f) => {
    const [a, d, w] = [c, '#3a3350', '#fff3dc'].map(paint)
    box(q, -5, 3, -17, 10, 12, 27, a); f.line([-5.02, 9, -17], [-5.02, 9, 10]); f.line([5.02, 9, -17], [5.02, 9, 10]); for (let i = 1; i < 9; i++) for (const k of [-5.04, 5.04]) f.line([k, 3, -17 + i * 3], [k, 15, -17 + i * 3])
    for (const k of [-5.06, 5.06]) q.triangles([[k, 6, -12], [k, 6, 6], [k, 12, 2], [k, 6, -12], [k, 12, 2], [k, 12, -12]], w)
    box(q, -4.6, 2, 11, 9.2, 10, 7, d); sheet(q, -4, 6.6, 18.06, 8, 4.4, glow('#9ad8ff', 0.7)); for (const k of [-3.4, 3.4]) orb(q, k, 3.6, 18, 0.8, glow('#fff0c0'), 8)
    for (const z of [-13, -8, 14]) for (const k of [-4.4, 4.4]) q.add(new T.CylinderGeometry(1.9, 1.9, 1.6, 12).rotateZ(Math.PI / 2).translate(k, 1.9, z), paint('#2a2440'), 40)
    for (const k of [-1, 1]) { poly(q, [[k * 4.8, 3.2, -17.1], [k * 0.2, 3.2, -17.1], [k * 0.2, 14.8, -17.1], [k * 4.8, 14.8, -17.1]], d); bar(q, [k * 1.4, 4, -17.4], [k * 1.4, 14, -17.4], 0.3, w) }
  }
  ;[[-62, -474, 0.14], [-22, -484, 0.03], [22, -484, -0.03], [62, -474, -0.14]].forEach(([x, z, a], i) => { p.put(truck(['#d84a88', '#3a8fb0', '#e0a03a', '#7a5fd0'][i]), x, 0, z, a); s.wall(x, z, 10.4, 36, 15, (-a * 180) / Math.PI) })
  p.put((q, f) => {
    const [a, b, metal] = ['#4a4468', '#6a6490', '#c8c4dc'].map(paint)
    for (let i = 0; i < 30; i++) { const k = i % 2 ? 1 : -1; const [x, z] = [k * (92 + roll() * 52), -424 - roll() * 34]; const [w, h, d] = [3 + roll() * 3, 2.6 + roll() * 2.6, 3]; for (let j = 0; j <= (i % 3 === 0 ? 1 : 0); j++) { box(q, x, j * h, z, w, h, d, (i + j) % 2 ? a : b); q.line([x, j * h + h * 0.7, z + d + 0.02], [x + w, j * h + h * 0.7, z + d + 0.02]); for (const u of [0.25, 0.75]) box(q, x + w * u - 0.2, j * h + h * 0.55, z + d, 0.4, 0.6, 0.15, metal, false) } s.wall(x + w / 2, z + d / 2, w, d, h * 2) }
    // cables, all of them to the same plug
    for (let i = 0; i < 9; i++) { const x = -40 + i * 10; f.line([x, 0.2, -427], [x * 0.7 + 3, 0.2, -440], [x * 0.3 - 4, 0.2, -452], [2, 0.2, -462]) } box(q, -2, 0, -465, 5, 5, 3, metal); sheet(q, -1, 1.6, -461.9, 3, 2, glow('#7dffb0'))
  })
  s.wall(0.5, -463.5, 5, 3, 5)
  signs.push({ text: 'DO NOT UNPLUG', high: 1, ink: '#2a2440', under: '#ffd84a', at: [0.5, 4.3, -461.8], most: 4.6 }, { text: 'ONE MORE, THEN HOME', high: 3, ink: '#ffd84a', hand: true, at: [0, 14, bowlAt(1.5, -0.3)[1]], most: 40 })
  s.act(0.5, -459, 5, 'E: unplug it', () => { sound.click(); HOURS.hBeat.value = 1; say(pick(['For one moment it is quiet. Four thousand people look at you. You plug it back in', 'It was the coffee machine. That is worse', 'It says DO NOT, and you did. Somewhere a planet stopped turning. It is fine now'])) }, 0)
  s.someone('Roadie', 'lug', '#8fd66a', '#3a3350', 34, -452, 8, ['We were meant to pack up after the last song. So', 'Four trucks. One of them is only for the other three', 'If it is heavy, it is mine. If it is very heavy, it is a tambourine'])
  s.someone('Roadie, off duty', 'block', '#ffb03a', '#3a3350', -38, -454, 0, ['My break began in the nineties', 'I have heard it nine million times from behind. I would like to see it from the front, once'])
  yield

  // whoever came to sit. They hop in four groups, and that is all the work they make
  const tints = ['#ff9a6a', '#7ac8ff', '#8fd66a', '#d98bff', '#ffd05c', '#5fd0c0', '#ff9ab8', '#b0a0e8'].map(paint)
  const wear = ['#c0432f', '#2f7f9a', '#5a46a0', '#d9a02f', '#3f8f6a', '#b83a7a'].map(paint)
  const groups = Array.from({ length: 4 }, () => new Pile())
  const draws = groups.map((): ((q: Solid) => void)[] => [])
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < 168; i++) {
    const u = ((i + 0.5) / 168) * 3
    if (roll() > (u > 1.2 && u < 1.8 ? 0.42 : 0.66)) continue
    const [x, z] = bowlAt(u, first + (j + 0.72) * row)
    const [y, tall, skin, cloth, n] = [base + j * up + 1.2, 2.6 + roll() * 1.6, tints[Math.floor(roll() * 8)], wear[Math.floor(roll() * 6)], Math.floor(roll() * 20)]
    draws[(i + j) % 4].push((q) => {
      q.add(new T.CylinderGeometry(0.62, 0.95, tall, 6).translate(x, y + tall / 2, z), cloth, 180); q.add(new T.IcosahedronGeometry(0.85 + (n % 3) * 0.15, 0).translate(x, y + tall + 0.5, z), skin, 180)
      if (n < 4) { bar(q, [x + 0.7, y + tall, z], [x + 1, y + tall + 2.8, z], 0.16, cloth); bar(q, [x + 1, y + tall + 2.6, z], [x + 1.1, y + tall + 4.4, z], 0.34, glow(['#4fe6ff', '#ff7ac0', '#ffd84a', '#7dffb0'][n])) }
    })
  }
  for (const [k, g] of groups.entries()) {
    g.put((q) => { for (const d of draws[k]) d(q) })
    const o = g.build(s.root, { dress, shadow: false })
    s.turns.push((_, t) => { if (Math.hypot(s.me.x, s.me.z + 360) < 620) o.position.y = Math.max(0, Math.sin(t * 5 + k * 0.7)) ** 3 * 0.55 + HOURS.hBeat.value * 0.7 })
    yield
  }
}

/** Houses where there were gaps one could walk out through, and something in the gaps that are too narrow for a house. */
function* rows(s: Stage, p: Pile, fair: Pile, signs: Sign[]): Steps {
  const base = { rich: true, step: 11.6, win: [4.6, 7] as [number, number] }
  // beside the avenue, with their fronts to the Pit
  const pit: [House, string, string][] = [
    [{ ...base, x: 140, z: -250, turn: Math.PI, w: 62, d: 20, floors: 5, gap: 7.6, style: 'bands', look: LATE[1], seed: 71, roof: [1, 4] }, 'BOX OFFICE. SOLD OUT SINCE NOON', '#ffd84a'],
    [{ ...base, x: -140, z: -250, turn: Math.PI, w: 62, d: 20, floors: 6, gap: 7.2, style: 'grid', look: LATE[0], seed: 72, roof: [2, 0] }, 'THE AFTER PARTY (WAITING LIST)', '#ff4fa0'],
  ]
  for (const [h, title, neon] of pit) { house(s, p, h); p.put(shop(h.w - 4, neon, true), h.x, 0, h.z, h.turn); signs.push({ text: title, high: 2.8, ink: neon, at: [h.x, 13.2, h.z - 1.6], turn: Math.PI, most: h.w - 9 }) }
  yield
  // along the boards, with their fronts to the sea
  const SHOPS: [z: number, w: number, floors: number, title: string, color: string][] = [[-6.5, 50, 4, 'KITES, WITHOUT STRINGS', '#e0523f'], [45, 52, 5, 'ICE, AND CREAM', '#3aa8a0'], [95, 47, 4, 'ROOMS BY THE MINUTE', '#ffc23a'], [-186.5, 50, 5, 'SUNBURN TO GO', '#e0703f'], [-238, 52, 4, 'HALL OF ONE MIRROR', '#8a6ad0'], [-291.5, 53, 5, 'BUCKETS, NO BOTTOMS', '#3a8fb0']]
  for (const [i, [z, w, floors, title, color]] of SHOPS.entries()) {
    house(s, fair, { ...base, step: 11, x: 252, z, turn: WEST, w, d: 29, floors, gap: [7.6, 8.2, 7][i % 3], style: (['bay', 'arch', 'grid'] as const)[i % 3], look: SEASIDE[i % 3], seed: 80 + i, roof: [[3, 1], [0, 3], [5, 2]][i % 3] })
    fair.put(shop(w - 6, color, false), 252, 0, z, WEST); signs.push({ text: title, high: 2.8, ink: '#fffaf0', at: [253.5, 13.2, z], turn: WEST, most: w - 10 })
    yield
  }
  // gates, each of them with a reason
  const gate = (w: number, say_: string): Draw => (q, f) => {
    const [iron, bin, lid] = ['#5a6480', '#3a8f80', '#2f6f68'].map(paint)
    box(q, -w / 2, 0, -1, w, 1, 1.2, iron); box(q, -w / 2, 12, -1, w, 1, 1.2, iron); for (let u = -w / 2 + 0.3; u < w / 2; u += 1.1) bar(q, [u, 1, -0.4], [u, 14, -0.4], 0.24, iron); f.line([-w / 2, 7, -0.2], [w / 2, 7, -0.2])
    for (let u = -w / 2 + 2.4; u < w / 2 - 1.6; u += 4.4) { box(q, u - 1.7, 0, 0.6, 3.4, 4.4, 2.8, bin); box(q, u - 1.9, 4.4, 0.4, 3.8, 0.6, 3.2, lid) }
    if (say_) box(q, -Math.min(w, 8) / 2, 7.4, -0.2, Math.min(w, 8), 3.4, 0.3, paint('#fff3dc'))
  }
  const GATES: [x: number, z: number, turn: number, w: number, text: string, pile: Pile][] = [[158, -75, Math.PI, 9, 'STAFF. BE STAFF', p], [256, 110, Math.PI, 9, 'NO HOTEL HERE', fair], [-84, 59.6, Math.PI, 4.4, '', p], [88, 61, Math.PI, 3, '', p]]
  for (const [x, z, turn, w, text, pile] of GATES) { pile.put(gate(w, text), x, 0, z, turn); s.wall(x, z - 1.4, w, 5, 40); if (text) signs.push({ text, high: 1.3, ink: '#2a2136', at: [x + Math.sin(turn) * 0.2, 9.1, z + Math.cos(turn) * 0.25], turn, most: 7.4 }) }
  // and pipes down the slots between two houses
  for (const x of [109, 159, 209.5]) { p.put((q) => { box(q, -1.4, 0, -6, 2.8, 52, 2, paint('#a8785f')); for (const u of [-0.5, 0.6]) bar(q, [u, 0, -3.6], [u, 50, -3.6], 0.6, paint('#8a9ab0')) }, x, 0, -116); s.wall(x, -119, 3.4, 5, 50) }
}

/** Backstage ends at a sky, and it is a good one. Only from close by one sees that it comes in rolls. */
function* lot(s: Stage, sound: Around['sound'], p: Pile, signs: Sign[]): Steps {
  const { x: X, from, to, corner, high } = LOT
  const line: Point[] = [[X, from]]
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); line.push([X - corner + Math.cos(a) * corner, to - corner + Math.sin(a) * corner]) }
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); line.push([-X + corner - Math.sin(a) * corner, to - corner + Math.cos(a) * corner]) }
  line.push([-X, from])
  // laid out flat, as it was painted: how far along it, and where that is
  const along = [0]
  for (let i = 1; i < line.length; i++) along.push(along[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const whole = along[along.length - 1]
  const at = (d: number, y: number, off = 0): Corner => {
    const i = Math.max(1, along.findIndex((a) => a >= Math.min(d, whole - 1e-6)))
    const k = (d - along[i - 1]) / (along[i] - along[i - 1])
    const [[a, b], [c, e]] = [line[i - 1], line[i]]
    const l = Math.hypot(c - a, e - b)
    return [a + (c - a) * k + ((b - e) / l) * off * -1, y, b + (e - b) * k + ((c - a) / l) * off * -1]
  }
  const cuts = [...new Set([...along, ...Array.from({ length: Math.ceil(whole / 8) }, (_, i) => i * 8)])].sort((a, b) => a - b)
  // off: how far in front of the canvas, toward whoever looks at it
  const inward = at(whole / 2, 0, 1)[2] < to ? 1 : -1
  /** Anything painted on it: a strip between two heights, which follow it around. */
  const strip = (q: Solid, d0: number, d1: number, low: (d: number) => number, top: (d: number) => number, c: T.Color, off: number) => {
    const all = [d0, ...cuts.filter((d) => d > d0 + 0.01 && d < d1 - 0.01), d1]
    for (let i = 1; i < all.length; i++) { const [a, b] = [all[i - 1], all[i]]; const o = off * inward; q.triangles([at(a, low(a), o), at(b, low(b), o), at(b, top(b), o), at(a, low(a), o), at(b, top(b), o), at(a, top(a), o)], c) }
  }
  const roll = dice(404)
  p.put((q, f) => {
    const sky = ['#ffe2b8', '#ffd0b0', '#f4b8c0', '#c8a8d8', '#9a9ade', '#7a8ed8'].map(paint)
    const steps = [0, 20, 30, 41, 53, 65, high]
    for (let i = 0; i < sky.length; i++) strip(q, 0, whole, () => steps[i], () => steps[i + 1], sky[i], 0)
    const puff = (d: number, y: number, w: number, h: number, off: number) => { const c = paint('#fff6e8'); for (let i = 0; i < 12; i++) { const [a, b] = [(i / 12) * Math.PI, ((i + 1) / 12) * Math.PI]; q.triangles([at(d, y, off * inward), at(d + Math.cos(a) * w, y + Math.sin(a) * h, off * inward), at(d + Math.cos(b) * w, y + Math.sin(b) * h, off * inward)], c) } }
    // hills, and behind them a town that has been copied from the real one
    for (let d = 14; d < whole - 20; ) { const [w, h] = [9 + roll() * 12, 24 + roll() * 24]; strip(q, d, d + w, () => 0, () => h, paint(['#c898c0', '#b88ab8', '#d8a8c0'][Math.floor(roll() * 3)]), 0.12); for (let y = 16; y < h - 4; y += 5) for (let u = d + 2; u < d + w - 2; u += 3.4) if (roll() < 0.6) strip(q, u, u + 1.5, () => y, () => y + 2.4, paint('#ffe9a8'), 0.2); d += w + roll() * 9 }
    strip(q, 0, whole, () => 0, (d) => 13 + Math.sin(d * 0.03) * 5 + Math.sin(d * 0.071 + 1) * 3, paint('#8fb08a'), 0.3)
    strip(q, 0, whole, () => 0, (d) => 7 + Math.sin(d * 0.045 + 2) * 3.4, paint('#6f9a78'), 0.4)
    for (let i = 0; i < 15; i++) { const [d, y] = [20 + roll() * (whole - 70), 40 + roll() * 28]; for (let k = 0; k < 4; k++) puff(d + k * 5.4, y + (k % 2) * 1.2, [5, 6.6, 7, 4.6][k], [2.2, 3.8, 3.4, 1.9][k], 0.12 + k * 0.02); strip(q, d - 4, d + 20, () => y - 0.9, () => y + 0.3, paint('#fff6e8'), 0.22) }
    // the sun is a lamp, and it has a cord
    const sun = at(whole * 0.66, 50, inward * 1.2)
    orb(q, ...sun, 6, glow('#fff0b0'), 18); bar(q, [sun[0], 56, sun[2]], [sun[0], high + 2, sun[2]], 0.3, paint('#4a4660'))
    // it comes in rolls
    for (let d = 24; d < whole; d += 24) f.line(at(d, 0, inward * 0.5), at(d, high, inward * 0.5))
    // one corner has come loose, and behind it there is only wood
    const [a, b] = [whole * 0.36, whole * 0.36 + 13]
    poly(q, [at(a, high - 1, inward * 0.6), at(b, high - 1, inward * 0.6), at(a, high - 24, inward * 0.6)], made('planks', '#c9a06c', { size: 2, wear: 1 })); poly(q, [at(b, high - 1, inward * 0.7), at(a, high - 24, inward * 0.7), at(a + 7, high - 22, inward * 5)], paint('#f4ead2'))
    // what it all hangs from, with lamps along it
    for (let i = 1; i < cuts.length; i++) { bar(q, at(cuts[i - 1], high + 1), at(cuts[i], high + 1), 1.2, paint('#8a84a0')); if (i % 3 === 0) { const l = at(cuts[i], high - 1, inward * 3); can(q, l[0], l[1], l[2], 1.3, 2, paint('#4a4660'), 9, 0.8); orb(q, l[0], l[1], l[2], 0.9, glow('#fff0c0'), 7) } }
    // from outside it is boards
    strip(q, 0, whole, () => 0, () => high, made('planks', '#b8946a', { size: 3, wear: 1 }), -1)
    for (const k of [-1, 1]) { box(q, k > 0 ? 96 : -X, 0, from - 0.8, X - 96, high - 2, 1, made('planks', '#c9a06c', { size: 2, wear: 1 })); for (const u of [104, 128, 152]) { bar(q, [k * u, 0, from + 9], [k * u, 40, from + 0.4], 0.7, paint('#a8744f')); bar(q, [k * u, 0, from + 0.5], [k * u, high - 2, from + 0.5], 0.7, paint('#a8744f')) } }
    sheet(q, -4, 0, to - 0.7, 8, 12, paint('#3aa8a0')); frame(q, -4, 0, to - 0.8, 8, 12); orb(q, 2.8, 5.6, to - 1, 0.4, paint('#ffc23a'), 8); box(q, -3, 13.4, to - 1, 6, 2.2, 0.5, glow('#ff5b4a'))
  })
  solid(s, line, high, 2); for (const k of [-1, 1]) s.wall(k * (X + 96) / 2, from, X - 96, 2, high)
  signs.push({ text: 'EXIT', high: 1.5, ink: '#fff6e0', at: [0, 14.5, to - 1.1], turn: Math.PI, most: 5 }, { text: 'SKY. WET PAINT', high: 2.4, ink: '#2a2136', under: '#ffd84a', hand: true, at: [-46, 6, to - 1.2], turn: Math.PI, most: 18 }, { text: 'QUIET, PLEASE. ROLLING SINCE THE BEGINNING', high: 2.2, ink: '#fff3dc', under: '#b83a3a', at: [126, 20, from + 0.8], most: 44 }, { text: 'PROPS. SIGN FOR THEM', high: 2.4, ink: '#fff3dc', under: '#3a5f8a', at: [-126, 20, from + 0.8], most: 34 })
  s.act(0, to - 6, 7, 'E: leave by the exit', () => { sound.door(); say(pick(['Behind the door is a wall, with a door painted on it', 'It opens. There is more sky behind it, in another shade. “Close it,” somebody calls. “You let the evening out”', 'It is an exit in the sense that it says so'])) })
  s.act(-46, to - 5, 6, 'E: touch the sky', () => { sound.step(false, true); say(pick(['It is still wet. You have left a cloud', 'It is rough, and a little warm. Close up it is mostly pink', 'There. Now that was always there'])) })
  yield
  // what a lot needs: a camera on rails, a car for forty steps, something to wear, and something to eat
  p.put((q, f) => {
    const [steel, dark, red, wood, white] = ['#a8b0c8', '#3a3a50', '#d9604a', '#a8744f', '#fff6e0'].map(paint)
    for (const z of [103, 107]) bar(q, [-44, 0.4, z], [-4, 0.4, z], 0.4, steel); for (let x = -43; x < -4; x += 3) box(q, x, 0, 101.6, 0.8, 0.3, 6.8, wood)
    box(q, -27, 0.8, 102, 6, 1, 6, dark); bar(q, [-24, 1.8, 105], [-24, 7, 105], 0.7, steel); box(q, -26, 7, 103.6, 4, 2.6, 5, dark); q.add(new T.CylinderGeometry(0.9, 0.7, 1.6, 12).rotateX(Math.PI / 2).translate(-24, 8.2, 102.9), steel, 40); for (const z of [104.6, 107]) q.add(new T.CylinderGeometry(1.4, 1.4, 0.5, 14).rotateZ(Math.PI / 2).translate(-24, 10.8, z), dark, 40)
    for (const [x, z, t] of [[-16, 114, 0], [-11, 115, 1], [-31, 114, 2]]) { for (const u of [-1.4, 1.4]) { bar(q, [x + u, 0, z - 1], [x + u, 2.8, z + 1], 0.24, wood); bar(q, [x + u, 0, z + 1], [x + u, 5.6, z - 0.4 + 1.2], 0.24, wood) } sheet(q, x - 1.4, 3.6, z + 0.9, 2.8, 1.8, [red, paint('#3aa8a0'), dark][t]); box(q, x - 1.4, 2.5, z - 1, 2.8, 0.2, 2, [red, paint('#3aa8a0'), dark][t]) }
    for (const [x, z, c] of [[66, 112, '#fffaf0'], [-78, 166, '#ffc23a']] as const) { const a = paint(c); box(q, x - 2.6, 1, z - 5, 5.2, 1.6, 10, a); box(q, x - 2.4, 2.6, z - 0.6, 4.8, 1.8, 1, dark); box(q, x - 2.4, 2.6, z + 2.8, 4.8, 1.8, 1, dark); for (const u of [-2.4, 2.4]) { bar(q, [x + u, 2.6, z - 3], [x + u, 7, z - 2.4], 0.2, steel); bar(q, [x + u, 2.6, z + 4], [x + u, 7, z + 3.6], 0.2, steel); for (const v of [-3.4, 3.2]) q.add(new T.CylinderGeometry(1.1, 1.1, 0.8, 11).rotateZ(Math.PI / 2).translate(x + u, 1.1, z + v), dark, 40) } box(q, x - 2.9, 7, z - 3, 5.8, 0.4, 7.4, a) }
    for (let n = 0; n < 4; n++) { const [x, z] = [104 + (n % 2) * 24, 112 + Math.floor(n / 2) * 12]; bar(q, [x - 8, 7.4, z], [x + 8, 7.4, z], 0.3, steel); for (const u of [-8, 8]) bar(q, [x + u, 0, z], [x + u, 7.4, z], 0.3, steel); for (let i = 0; i < 14; i++) { const h = 3 + roll() * 2.6; poly(q, [[x - 7.4 + i * 1.1, 7.2, z - 0.9], [x - 7.4 + i * 1.1, 7.2, z + 0.9], [x - 7.3 + i * 1.1, 7.2 - h, z + 1.5], [x - 7.3 + i * 1.1, 7.2 - h, z - 1.5]], paint(['#d9604a', '#3aa8a0', '#ffc23a', '#8f7be0', '#f4ecdc', '#e8637a'][Math.floor(roll() * 6)])) } }
    box(q, -126, 0, 112, 22, 3, 5, white); for (let i = 0; i < 9; i++) orb(q, -124 + i * 2.2, 3.4, 113 + (i % 3) * 1.1, 0.6, paint(['#d99a4a', '#e0705a', '#8fc06a'][i % 3]), 7); can(q, -107, 3, 114.4, 1.1, 2.6, steel, 12); for (let i = 0; i < 6; i++) can(q, -120 + i * 1.1, 3, 116, 0.35, 0.8, red, 7)
    f.line([-126, 1.4, 117.02], [-104, 1.4, 117.02])
  }, 0, 0.1, 0)
  s.wall(-24, 105, 6, 6, 11); s.wall(66, 112, 6, 11, 7); s.wall(-78, 166, 6, 11, 7); s.wall(-115, 114.5, 22, 5, 3); for (let n = 0; n < 4; n++) s.wall(104 + (n % 2) * 24, 112 + Math.floor(n / 2) * 12, 16.4, 2.6, 7)
  signs.push({ text: 'FOR THE CAST. YOU ARE THE CAST', high: 1.1, ink: '#6a3a2a', at: [-115, 1.7, 117.3], most: 20 })
  s.act(-115, 120, 7, 'E: take something from the table', () => { sound.munch(); say(pick(['It is made of wax. So is the next one', 'The coffee is real. It is the only thing here that is', 'You take a sandwich. It was in an episode, and it has fans'])) })
  s.act(-24, 110.6, 6, 'E: look through the camera', () => { sound.click(); say(pick(['It shows you, from behind, looking through a camera', 'It is pointed at the kitchen. Nobody has come home yet', 'The little red light is on. How long has it been on?'])) })
  s.someone('Whoever paints the sky', 'stilt', '#7ac8ff', '#fff6e0', -40, to - 12, 5, ['They wanted evening. Then morning. Now they want “both”', 'I have done this cloud eleven times. It was fine the second time', 'If you walk far enough that way you get paint on your nose'])
  s.someone('Assistant to the assistant', 'bird', '#ffc23a', '#5a46a0', -58, 110, 14, ['You are on in five. I have said that to everybody', 'Did you sign for that face?', 'There is a car to the table. It is eleven steps, but there is a car'])
  s.someone('Understudy', 'twins', '#ff9ab8', '#3aa8a0', 92, 126, 12, ['I know all of your lines. Just so you know', 'Nobody has been ill in forty years. I have stopped hoping. Cough?'])
}

/** Both ends of the summer. Behind the rocks it goes on, with more huts, and nobody in them. */
function rocks(s: Stage, p: Pile, signs: Sign[]) {
  const roll = dice(919)
  for (const [z, out] of [[FAIR.south + 6, 1], [FAIR.north - 6, -1]] as const) {
    p.put((q) => { const c = ['#a89a9a', '#8f8490', '#beb0a8'].map(paint); for (let i = 0; i < 44; i++) { const r = 4.4 + roll() * 3.6; q.add(new T.IcosahedronGeometry(r, 0).scale(1.2, 1, 1).rotateY(roll() * 6).translate(368 + (i % 22) * 6.3 + roll() * 3, (i > 21 ? 5 : 1.4) + roll() * 2, z + out * (1 + roll() * 6)), c[i % 3], 20) } })
    s.wall(434, z + out * 2, 138, 9, 11)
    // more of the same, for whoever looks over them
    for (let i = 0; i < 16; i++) { const c = paint(['#e0523f', '#3aa8a0', '#ffc23a', '#f4ecdc', '#8f7be0'][i % 5]); p.put((q) => { box(q, -4, 0.8, -8, 8, 8, 8, c); for (const k of [-1, 1]) poly(q, [[0, 13, 0.8], [0, 13, -8.8], [k * 5, 8, -8.8], [k * 5, 8, 0.8]], paint('#fffaf0')) }, 379, 0, z + out * (22 + i * 12), WEST) }
    for (let i = 0; i < 12; i++) p.put((q) => { bar(q, [0, 0, 0], [0.6, 8, 0], 0.24, paint('#fffaf0')); q.add(new T.ConeGeometry(5, 2.2, 10).translate(0.6, 8.6, 0), paint(['#e0523f', '#3aa8a0', '#ffc23a'][i % 3]), 30) }, 400 + roll() * 40, 0, z + out * (18 + roll() * 170))
    signs.push({ text: out > 0 ? 'THE SUMMER ENDS HERE' : 'AUGUST GOES ON. YOU DON’T', high: 2, ink: '#fffaf0', under: '#1f8f8a', at: [404, 9.4, z - out * 7], turn: out > 0 ? Math.PI : 0, most: 30, both: true })
    p.put((q) => { for (const k of [-12, 12]) bar(q, [k, 0, 0], [k, 10, 0], 0.6, paint('#a8744f')) }, 404, 0, z - out * 6.6)
    s.wall(404, z - out * 6.6, 25, 1, 10)
  }
  // the boards end at a fence, with holes to put one’s head through
  const z = FAIR.north
  p.put((q, f) => {
    const all = ['#e0523f', '#ffc23a', '#3aa8a0', '#8f7be0', '#f08a4a'].map(paint)
    for (let i = 0; i < 10; i++) { const x = 254 + i * 11.2; box(q, x, 0, z - 1, 11.2, 17, 1, all[i % 5]); q.add(new T.CircleGeometry(5.6, 16, 0, Math.PI).translate(x + 5.6, 17, z - 0.4), all[i % 5], 60); if (i % 2) { q.add(new T.CircleGeometry(1.1, 14).translate(x + 5.6, 8.6, z + 0.06), paint('#3a2f48'), 90); box(q, x + 3, 1.6, z + 0.02, 5.2, 5.6, 0.1, paint('#fff3dc'), true); f.line([x + 5.6, 1.6, z + 0.2], [x + 5.6, 5, z + 0.2]); q.add(new T.TorusGeometry(1.5, 0.3, 6, 14).translate(x + 5.6, 8.6, z + 0.1), paint('#fff3dc'), 60) } else for (let k = 0; k < 4; k++) q.add(new T.CircleGeometry(1.2 - k * 0.15, 5).translate(x + 2.6 + k * 2, 5 + (k % 2) * 5, z + 0.06), paint('#fff3dc'), 90) }
    for (let i = 0; i <= 40; i++) orb(q, 254 + i * 2.8, 18.4 + Math.abs(Math.sin(i * 0.785)) * 4.4, z + 0.6, 0.5, glow(i % 2 ? '#ffe45c' : '#ff8a6a'), 6)
  })
  s.wall(310, z - 0.5, 112, 2, 24)
  s.act(310, z + 4, 9, 'E: put your head through', () => say(pick(['You are a strong man with a small fish. It suits you', 'From behind somebody says that this side is taken', 'You are two people on a bicycle. You are both of them'])))
}
