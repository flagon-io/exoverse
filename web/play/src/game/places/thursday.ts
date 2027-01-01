/**
 * Next Thursday. A square with a dance floor in the middle of it, tables all around, tall houses that lean in to see, and the hall of the
 * committee, which has a clock on it that counts down. What comes by at midnight is a comet, and it is somebody's bus. Who is where at which
 * second is in rules/places/thursday.ts: this only draws it, and does what one can do there.
 */
import * as T from 'three'
import { serverNow } from '@/rules/base/clock'
import { dice } from '@/rules/base/rough'
import { rect } from '@/rules/home/house'
import { around, BUS, boardAt, busAt, DOORS, EACH, type Farewell, FLOOR, LONG, MID, type Part, PARTS, RAD, REGULARS, regularAt, SHUTS, SQUARE, STANDS, standsNow, TABLE_AT, TABLES, LEAVES, weekAt } from '@/rules/places/thursday'
import { past } from '@/rules/story/story'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { TUNES } from '@/engine/sound/jukebox'
import type { Shape } from '@/scene/people/aliens'
import { can, orb } from '@/scene/kit/exoparts'
import { atDistance, box, caught, crowd, type Draw, later, letter, paint, Pile, poly, posed, say, type Sign, stranger, troupe, vivid } from '@/scene/kit/kit'
import { large } from '@/scene/kit/large'
import { bar, ring } from '@/scene/space/surface'
import { still } from '@/scene/earth/land'
import { ask, did, speak, story } from '@/state/story'
import { countryside } from './countryside'
import { lit, type Maker, pick } from './towns'

const [CREAM, INK, WOOD, DARK, GOLD, RED, TEAL, PLUM, WHITE, STEEL, BRASS, PANE, PINK, ICE] = ['#fdf0d2', '#3a2b4a', '#a8683f', '#5c3a3c', '#ffc93f', '#d9483b', '#35a097', '#7d4f94', '#fffaf0', '#a9b0bd', '#e0a83e', '#ffe08a', '#f58fae', '#cdf0fa'].map(paint)
const WALLS = ['#f3a487', '#f4c766', '#58ab9f', '#fbe6bd', '#a06fae', '#d4694c', '#a5c98c', '#82b4dc']
const ROOFS = ['#8c4257', '#4f4b80', '#b9523c', '#3b6c78', '#6b4a72']
const LAMPS = [GOLD, RED, TEAL, PINK, CREAM]
const deg = (turn: number) => (-turn * 180) / Math.PI
const HALL = { z: -236, w: 84, d: 30, y: 5 }

// ---------- what it is built of ----------
/** A window with a light behind it. Whoever lives there gave the curtains away. */
const pane = (q: Solid, f: Solid, x: number, y: number, z: number, w: number, h: number, on: boolean, shut: T.Color | null, pot: T.Color | null) => {
  box(q, x - w / 2 - 0.35, y - 0.35, z - 0.2, w + 0.7, h + 0.7, 0.5, CREAM)
  poly(q, [[x - w / 2, y, z + 0.33], [x + w / 2, y, z + 0.33], [x + w / 2, y + h, z + 0.33], [x - w / 2, y + h, z + 0.33]], on ? PANE : PLUM)
  f.line([x, y, z + 0.36], [x, y + h, z + 0.36]); f.line([x - w / 2, y + h * 0.56, z + 0.36], [x + w / 2, y + h * 0.56, z + 0.36])
  if (shut) for (const k of [-1, 1]) { const m = x + k * (w / 2 + 1.15); box(q, m - 0.7, y - 0.2, z, 1.4, h + 0.4, 0.3, shut); for (let i = 1; i < 5; i++) f.line([m - 0.55, y + (i * h) / 5, z + 0.33], [m + 0.55, y + (i * h) / 5, z + 0.33]) }
  if (pot) { box(q, x - w / 2 - 0.2, y - 1.2, z + 0.3, w + 0.4, 0.9, 1.1, WOOD); for (let i = 0; i < 4; i++) orb(q, x - w / 2 + 0.5 + (i * (w - 1)) / 3, y - 0.1, z + 0.9, 0.5, i % 2 ? pot : TEAL, 6) }
}
type House = { w: number; d: number; floors: number; wall: string; roof: string; top: 'step' | 'steep' | 'hat'; seed: number; rich: boolean; shop?: boolean }
/** Tall, narrow, and each floor a little further out than the one below, since everybody wanted to see. Its front is at +z. */
const house = ({ w, d, floors, wall, roof, top, seed, rich, shop }: House): Draw => (q, f) => {
  const roll = dice(seed)
  const [body, tile, trim] = [rich ? made('plaster', wall, { size: 3, wear: 1 }) : paint(wall), rich ? made('tiles', roof, { size: 2 }) : paint(roof), paint(wall).lerp(CREAM, 0.55)]
  const front = (i: number) => d / 2 + (i - 1) * 0.8
  box(q, -w / 2 - 0.3, 0, -d / 2, w + 0.6, 12, d + 0.2, rich ? made('ashlar', '#e9d3b0', { size: 1.5 }) : paint('#e9d3b0'), true, CREAM)
  const door = shop ? -w * 0.26 : 0
  if (rich) {
    box(q, door - 2.7, 0, d / 2, 5.4, 9.4, 0.5, CREAM); box(q, door - 2.1, 0, d / 2 + 0.3, 4.2, 8.4, 0.5, [RED, TEAL, PLUM, paint('#3f5f8f')][seed % 4]); orb(q, door + 1.5, 4, d / 2 + 1, 0.22, GOLD, 6)
    q.add(new T.TorusGeometry(0.95, 0.3, 6, 14).translate(door, 6, d / 2 + 1), paint('#6fae6a'), 50); box(q, door - 0.4, 4.7, d / 2 + 0.95, 0.8, 0.5, 0.3, RED)
    box(q, door - 3.2, 0, d / 2, 6.4, 0.5, 2.2, CREAM)
    if (shop) { pane(q, f, w * 0.17, 2.6, d / 2, w * 0.42, 5.8, true, null, null); for (let i = 0; i < 6; i++) { const x = w * 0.17 - w * 0.24 + i * w * 0.08; poly(q, [[x, 10.8, d / 2 + 0.2], [x + w * 0.08, 10.8, d / 2 + 0.2], [x + w * 0.08, 9.2, d / 2 + 3], [x, 9.2, d / 2 + 3]], i % 2 ? CREAM : RED) } }
    else for (const k of [-1, 1]) if (w > 17) pane(q, f, k * w * 0.33, 3.4, d / 2, 2.8, 4.6, true, null, k > 0 ? PINK : null)
  }
  for (let i = 1; i < floors; i++) {
    const [y, z] = [12 + (i - 1) * 11, front(i)]
    box(q, -w / 2, y, -d / 2, w, 11, d / 2 + z, body, true, trim)
    box(q, -w / 2 - 0.25, y - 0.5, z - 1, w + 0.5, 0.9, 1.3, rich ? DARK : trim)
    if (rich) for (let x = -w / 2 + 1; x < w / 2; x += 2.8) box(q, x, y - 1.3, z - 1, 0.7, 0.9, 1.2, DARK)
    const many = Math.max(2, Math.floor(w / 6.4))
    for (let j = 0; j < many; j++) { const x = (j - (many - 1) / 2) * (w / many); if (rich) pane(q, f, x, y + 3, z, 2.7, 5.4, roll() < 0.85, w / many > 6.2 && seed % 3 ? paint(['#3f7f7a', '#a8453c', '#5f5590'][seed % 3]) : null, roll() < 0.35 ? [PINK, GOLD, RED][j % 3] : null); else if (roll() < 0.8) box(q, x - 1.4, y + 3, z, 2.8, 5, 0.3, roll() < 0.8 ? PANE : PLUM) }
  }
  const [y, z] = [12 + (floors - 1) * 11, front(floors - 1)]
  const [x, up] = [w / 2 + 0.9, w * (top === 'hat' ? 1.35 : 0.82)]
  const back = -d / 2 - 0.4
  // the gable looks at the square, and the roof goes back from it
  poly(q, [[-w / 2, y, z], [w / 2, y, z], [0, y + up, z]], body); if (rich) { pane(q, f, 0, y + up * 0.22, z, 2.6, 4, true, null, null); q.add(new T.TorusGeometry(1.1, 0.25, 6, 14).translate(0, y + up * 0.62, z + 0.2), CREAM, 50) }
  const lift = (k: number): Corner[] => [[k * x, y - 0.8, z + 0.9], [0, y + up + 0.4, z + 0.9], [0, y + up + 0.4, back], [k * x, y - 0.8, back]]
  for (const k of [-1, 1]) { const p = lift(k); q.triangles([p[0], p[1], p[2], p[0], p[2], p[3]], tile); q.line(p[0], p[1], p[2], p[3], p[0]) }
  poly(q, [[-w / 2, y, back], [w / 2, y, back], [0, y + up, back]], trim)
  // from the back one sees the kitchens
  if (rich) for (let i = 0; i < floors; i++) for (const k of [-1, 1]) if (roll() < 0.85) { const [m, v] = [k * w * 0.26, i ? 4 + i * 11 : 4]; box(q, m - 1.7, v - 0.4, -d / 2 - 0.35, 3.4, 5.4, 0.5, CREAM); poly(q, [[m + 1.35, v, -d / 2 - 0.4], [m - 1.35, v, -d / 2 - 0.4], [m - 1.35, v + 4.6, -d / 2 - 0.4], [m + 1.35, v + 4.6, -d / 2 - 0.4]], roll() < 0.7 ? PANE : PLUM); f.line([m, v, -d / 2 - 0.44], [m, v + 4.6, -d / 2 - 0.44]) }
  if (top === 'step') { const n = 5; for (let i = 0; i < n; i++) { const [a, b] = [(w / 2 + 0.8) * (1 - i / n), (up * i) / n]; for (const k of [-1, 1]) box(q, k > 0 ? a - w / n / 1.6 : -a, y + b, z - 0.6, w / n / 1.6, up / n + 1.6, 1.8, trim, true, CREAM) } box(q, -1.4, y + up - 1, z - 0.6, 2.8, 3.4, 1.8, trim, true, CREAM); orb(q, 0, y + up + 3.2, z + 0.3, 0.9, GOLD, 8) }
  else if (rich) { can(q, 0, y + up, z, 0.25, 3.4, BRASS, 6); poly(q, [[0, y + up + 3.4, z], [2.8, y + up + 2.6, z], [0, y + up + 1.8, z]], [RED, TEAL, GOLD][seed % 3]) }
  // from further out one sees all of it from the back, and that there is somebody home
  if (!rich) for (let i = 0; i < floors; i++) for (let j = 0; j < 2; j++) {
    const [m, v] = [(j - 0.5) * w * 0.5, i ? 4 + i * 11 : 4]
    if (roll() < 0.85) box(q, m - 1.5, v, back + 0.1, 3, 5, 0.4, roll() < 0.62 ? PANE : PLUM)
    if (i) for (const k of [-1, 1]) if (roll() < 0.7) box(q, k > 0 ? w / 2 : -w / 2 - 0.3, v, (j - 0.5) * d * 0.46 - 1.3, 0.3, 5, 2.6, roll() < 0.62 ? PANE : PLUM)
  }
  // a chimney that was put on by somebody who had been told not to bother
  const c = (seed % 2 ? 1 : -1) * w * 0.27
  box(q, c - 1.3, y + up * 0.3, -d * 0.2, 2.6, up * 0.5 + 5, 2.6, rich ? made('brick', '#b9604a') : paint('#b9604a'), true, DARK); box(q, c - 1.6, y + up * 0.8 + 5, -d * 0.2 - 0.3, 3.2, 0.7, 3.2, CREAM); can(q, c, y + up * 0.8 + 5.7, -d * 0.2 + 1.3, 0.7, 1.6, RED, 8, 0.6)
}
const chair = (c: T.Color): Draw => (q) => {
  for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) box(q, x - 0.12, 0, z - 0.12, 0.24, z > 0 ? 4.6 : 2.1, 0.24, DARK, false)
  box(q, -1, 2, -1, 2, 0.3, 2, c); for (const y of [2.9, 3.8]) box(q, -0.9, y, 0.7, 1.8, 0.5, 0.2, c)
}
/** It has two floors, a number, and frost on it. Its front is at -z, and its door on the right. */
const coach: Draw = (q, f) => {
  const [L, W, H] = [BUS.long, BUS.wide, 17]
  const [blue, low] = [paint('#5fb4d8'), paint('#f6f3e6')]
  const side = (y0: number, y1: number, c: T.Color, in_ = 0) => q.prism([[-W / 2 + in_, L / 2 - in_], [W / 2 - in_, L / 2 - in_], [W / 2 - in_, -L / 2 + 5], [W / 2 - 2.6, -L / 2 + in_], [-W / 2 + 2.6, -L / 2 + in_], [-W / 2 + in_, -L / 2 + 5]], y0, y1, c, c)
  side(1.6, 8.4, blue); side(8.4, 9.3, low, -0.2); side(9.3, H - 1.4, blue); side(H - 1.4, H, WHITE, 0.4)
  // what it stands on, once it has slowed down
  for (const z of [-17, 17]) { for (const x of [-4, 4]) can(q, x, 0, z, 2.2, 1.7, INK, 12, 1.6); box(q, -4, 0.8, z - 1, 8, 0.9, 2, STEEL) }
  for (const k of [-1, 1]) for (const [y, h] of [[3.6, 3.7], [10.4, 3.8]]) for (let i = 0; i < 8; i++) {
    const z = -L / 2 + 7.4 + i * 6.2; if (k > 0 && y < 5 && i === 0) continue
    const x = k * (W / 2 + 0.06)
    poly(q, [[x, y, z], [x, y, z + 5], [x, y + h, z + 5], [x, y + h, z]], (i * 3 + (y > 5 ? 1 : 0) + k) % 7 ? PANE : PINK)
    // who is on it: most of them are asleep, and lean on the glass
    if ((i * 5 + (k > 0 ? 2 : 0) + (y > 5 ? 1 : 0)) % 3 === 0) { const c = paint(WALLS[(i + (k > 0 ? 3 : 0)) % 8]); orb(q, k * (W / 2 - 0.2), y + 1.3, z + 2.2, 1.1, c, 9); f.line([x + k * 0.6, y + 1.5, z + 1.7], [x + k * 0.6, y + 1.4, z + 2.1]); f.line([x + k * 0.6, y + 1.5, z + 2.5], [x + k * 0.6, y + 1.4, z + 2.9]) }
  }
  for (const [y, h] of [[3.4, 4], [10.2, 4]]) poly(q, [[-W / 2 + 3, y, -L / 2 - 0.08], [W / 2 - 3, y, -L / 2 - 0.08], [W / 2 - 3, y + h, -L / 2 - 0.08], [-W / 2 + 3, y + h, -L / 2 - 0.08]], ICE)
  for (const x of [-2.9, 2.9]) { can(q, x, 2, -L / 2 - 0.2, 0, 0, GOLD, 6); q.add(new T.CylinderGeometry(0.8, 0.8, 0.5, 14).rotateX(Math.PI / 2).translate(x, 2.6, -L / 2 - 0.1), GOLD, 40) }
  // frost where the wind doesn't get to
  const roll = dice(41)
  for (let i = 0; i < 26; i++) { const z = -L / 2 + 10 + roll() * (L - 11); const x = (roll() - 0.5) * (W - 1); q.add(new T.ConeGeometry(0.4 + roll() * 0.8, 1 + roll() * 2.8 * (0.4 + z / L + 0.5), 5).translate(x, H + 0.5, z), i % 3 ? ICE : WHITE, 20) }
  for (let i = 0; i < 16; i++) q.add(new T.ConeGeometry(0.5 + roll() * 0.7, 2 + roll() * 3, 5).rotateX(Math.PI / 2).translate((roll() - 0.5) * W * 0.9, 2.4 + roll() * 13, L / 2 + 1), i % 3 ? ICE : WHITE, 20)
}

// ---------- what people say ----------
const LINES: Record<string, { wed: string[]; thu: string[] }> = {
  'Obadiah, who gives it away': { wed: ['Take the kettle. No, the good kettle', 'I have given away this house eleven thousand times. Nice people, all of them', 'What would I want with it tomorrow? Exactly'], thu: ['You haven’t seen a kettle? The good one', 'It is a very friendly sort of queue. Everybody has got somebody else’s lamp'] },
  'Nan Tuppence': { wed: ['Whatever it was, it is forgiven. That is four hundred years of practice', 'My sister and I make up every Wednesday. We are both looking forward to it already'], thu: ['It still counts. I checked with the committee', 'We don’t take it back. We just don’t bring it up'] },
  Wendeline: { wed: ['I have sat at the next table for six years. Tonight I will ask', 'It is easier when it is the last time. So it is always a bit easier'], thu: ['I asked! I really asked! Now I have to see them at the baker’s', 'Next Wednesday, then. I mean: there won’t be one, of course'] },
  'Perpetua, in the chair': { wed: ['The committee has met. It is tonight. This time we are nearly sure', 'We print the posters without a date. It saves a good deal of paper'], thu: ['The committee is as surprised as anybody', 'All in favor of next Thursday? Carried. It always is'] },
  'Ibbet, who worked it out': { wed: ['Midnight, on the dot. I was right about the speed, the way and the hour. I had not allowed for brakes', 'I told them, in the second week. They patted my hand, and asked whether I would be coming to the party'], thu: ['On the dot. Did you see? On the dot', 'Yes, I know what it is. So do they. Would you want to be the one who says it?'] },
  'Somebody with a ticket': { wed: ['I came for one evening, and had given away the way home by ten. That was sixty years ago', 'Nobody is from here. Ask anybody. They all came for the farewell'], thu: ['Same ticket next week. It says so on the back', 'I had a chair here. It was a brown one'] },
}
const DRIVER = ['Four hundred years on this line, and nobody has ever got on here', 'But look at them. All of them, every time, and dressed up for it. They come out to wave', 'There are bigger stops. There is no nicer one. Don’t tell them, they would only be embarrassed', 'I am four minutes ahead by the time I get here. I save them up for it']
const TAKEN = ['A kettle. It is the good one. You feel terrible', 'Half of a chess set. Somebody runs after you with the other half', 'A key. “It’s for the house,” they say. “The blue one. You’ll love the kitchen”', 'A trophy: SECOND PLACE, 1911. They are glad it goes to somebody who cares', 'A painting of a cow. By the end of the street, two people have asked whether they may have it']
const LEFT: [string, string][] = [['An old grudge', 'It goes at once. Somebody had wanted one to go with theirs'], ['Half a pack of chewing gum', 'They hold it up for everybody to see. There is applause'], ['Being right about something', 'It is heavier than it looks. Two of them carry it off']]
const FORGIVEN: [string, string][] = [['I finished the milk, and put it back', 'Nan stamps it: FORGIVEN. “We all have, dear”'], ['I said that I was five minutes away', 'Nan stamps it: FORGIVEN. “You were still in the bath, weren’t you?”'], ['I would rather not say', 'Nan stamps it without looking: FORGIVEN. “That’s the most popular one”']]
const SONG = [4, 3, 0, 4, 3]

/** What time it is there. While working on it, `week_` in the console moves it by so many seconds. */
const today = () => weekAt(serverNow() + (process.env.NODE_ENV === 'production' ? 0 : ((globalThis as { week_?: number }).week_ ?? 0) * 1000))

export const thursday: Maker = function* (s, { sound, eyes }) {
  const roll = s.roll
  const signs: Sign[] = []
  const [ground, square, near, right, left, hall, far, lights] = Array.from({ length: 8 }, () => new Pile())
  const live = troupe(s.root, 360, { dress: vivid(0.24) })
  let now = today()
  const mark = (what: Farewell) => did(`farewell:${what}`)
  const isThursday = () => now.part === 'bus' || now.part === 'after'
  yield

  // ---------- the ground ----------
  ground.put((q, f) => {
    q.flat(ring(64, DOORS + 26).map(([x, z]) => [x, z + MID.z] as [number, number]), () => 0.06, made('cobbles', '#c9a9a0', { size: 2 }))
    q.flat([[-13, 44], [13, 44], [16, -50], [-16, -50]], () => 0.08, made('cobbles', '#d9bca8', { size: 2 }))
    q.flat(ring(64, SQUARE - 26).map(([x, z]) => [x, z + MID.z] as [number, number]), () => 0.1, made('ashlar', '#ecd3b6', { size: 2.5, wear: 1 }))
    for (let i = 0; i < 60; i++) { const [x, z] = [(roll() - 0.5) * 300, 60 - roll() * 80]; if (Math.abs(x) > 18) f.line([x, 0.1, z], [x + 0.6, 1.2, z], [x + 1.1, 0.1, z]) }
  })
  // the floor, laid in rings, with a rim of brass that has been danced smooth
  square.put((q) => {
    const wood = ['#e2a765', '#c9854c', '#f0c283'].map((c) => made('planks', c, { size: 1 }))
    const [n, m] = [24, 5]
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [(j * FLOOR) / m, ((j + 1) * FLOOR) / m, (i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI]; const p = (r: number, k: number): [number, number] => [Math.sin(k) * r, Math.cos(k) * r]; q.flat(j ? [p(a, c), p(a, d), p(b, d), p(b, c)] : [p(b, c), [0, 0], p(b, d)], () => 0.2, wood[(i + j) % (j % 2 ? 2 : 3)]) }
    q.add(new T.TorusGeometry(FLOOR, 0.35, 6, 64).rotateX(Math.PI / 2).translate(0, 0.2, 0), BRASS, 60)
    const star = Array.from({ length: 16 }, (_, i): Corner => { const a = (i / 16) * Math.PI * 2; const r = i % 2 ? 1.8 : 4.4; return [Math.sin(a) * r, 0.24, Math.cos(a) * r] })
    for (let i = 0; i < 16; i++) q.triangles([[0, 0.24, 0], star[i], star[(i + 1) % 16]], i % 2 ? GOLD : RED); q.line(...star, star[0])
  }, MID.x, 0, MID.z)
  yield

  // ---------- the tables ----------
  TABLE_AT.forEach((a, i) => {
    const [x, z] = around(a, TABLES)
    const by = a * RAD
    square.put((q, f) => {
      const [cloth, run] = [[CREAM, WHITE][i % 2], [RED, TEAL, GOLD, PLUM][i % 4]]
      box(q, -LONG / 2, 2.7, -1.7, LONG, 0.35, 3.4, cloth); for (const k of [-1, 1]) poly(q, [[-LONG / 2, 3, k * 1.72], [LONG / 2, 3, k * 1.72], [LONG / 2, 1.5, k * 1.8], [-LONG / 2, 1.5, k * 1.8]], cloth)
      box(q, -LONG / 2 - 0.05, 3.05, -0.5, LONG + 0.1, 0.06, 1, run); for (const u of [-6.6, 6.6]) box(q, u - 0.3, 0, -1, 0.6, 2.7, 2, WOOD)
      for (let j = 0; j < 9; j++) { const u = -7 + j * 1.75; if (j % 4 === 2) { can(q, u, 3.1, 0, 0.13, 1.2, WHITE, 6); orb(q, u, 4.5, 0, 0.16, GOLD, 5, 1.6) } else if (j % 4 === 0) { can(q, u, 3.1, 0, 0.3, 0.9, [TEAL, PLUM][j % 8 ? 1 : 0], 8); can(q, u, 4, 0, 0.13, 0.7, TEAL, 6) } else { can(q, u, 3.1, 0.1, 0.9, 0.16, WHITE, 12); orb(q, u, 3.5, 0.1, 0.55, [RED, GOLD, PINK][j % 3], 7, 0.7) } }
      for (let j = 0; j < EACH; j++) { const u = (j - 2) * 3.1; can(q, u, 3.06, 1.1, 0.62, 0.1, [PINK, GOLD, ICE][j % 3], 10); can(q, u + 1, 3.06, 1, 0.2, 0.7, ICE, 7, 0.26); f.line([u - 0.9, 3.1, 0.7], [u - 0.9, 3.1, 1.5]) }
      // a bench on the inside, for whoever only came to look
      box(q, -LONG / 2 + 1, 1.5, -4.6, LONG - 2, 0.35, 1.5, WOOD); for (const u of [-6, 6]) box(q, u - 0.3, 0, -4.4, 0.6, 1.5, 1.1, DARK)
    }, x, 0, z, by)
    s.wall(x, z, LONG + 0.4, 3.6, 4, deg(by)); const [bx, bz] = around(a, TABLES - 3.9); s.wall(bx, bz, LONG - 2, 1.6, 1.9, deg(by))
  })
  yield

  // ---------- the way in ----------
  near.put((q, f) => {
    for (const k of [-1, 1]) { box(q, k * 15 - 1.6, 0, -1.6, 3.2, 3, 3.2, made('ashlar', '#e9d3b0', { size: 1 }), true, CREAM); can(q, k * 15, 3, 0, 0.7, 24, WOOD, 10, 0.55); orb(q, k * 15, 28, 0, 1.3, GOLD, 10); for (let i = 0; i < 6; i++) can(q, k * 15, 5 + i * 3.4, 0, 0.76, 0.7, i % 2 ? RED : CREAM, 10) }
    const n = 14
    const p = (u: number, v: number): Corner => [-14.4 + u * 28.8, 25.5 - v * 7.4 - Math.sin(u * Math.PI) * 2, Math.sin(u * 9) * 0.35]
    for (let i = 0; i < n; i++) q.triangles([p(i / n, 0), p((i + 1) / n, 0), p((i + 1) / n, 1), p(i / n, 0), p((i + 1) / n, 1), p(i / n, 1)], CREAM)
    for (const v of [0, 1]) q.line(...Array.from({ length: n + 1 }, (_, i) => p(i / n, v)))
    for (let i = 0; i < n; i++) { const [a, b] = [p(i / n, 1), p((i + 1) / n, 1)]; poly(q, [a, b, [(a[0] + b[0]) / 2, a[1] - 1.8, 0]], LAMPS[i % 5]) }
    f.line([-14, 27, 0], [14, 27, 0])
  }, 0, 0, -32)
  for (const k of [-1, 1]) s.wall(k * 15, -32, 3.4, 3.4, 27)
  signs.push({ text: 'FAREWELL!', high: 5, ink: '#d9483b', at: [0, 21.6, -31.4], most: 23 }, { text: 'Tonight. Positively the last one', high: 1.7, ink: '#3a2b4a', hand: true, at: [0, 18, -31.4], most: 22 }, { text: 'WELCOME BACK', high: 4.4, ink: '#35a097', at: [0, 20.6, -32.6], turn: Math.PI, most: 24 })
  // where one gets a ticket, and what is on it
  near.put((q, f) => {
    box(q, -3.4, 0, -3, 6.8, 3.4, 6, made('planks', '#c8553f'), true, CREAM); for (const x of [-3.2, 2.7]) for (const z of [-2.8, 2.3]) box(q, x, 3.4, z, 0.5, 6, 0.5, CREAM); box(q, -3.2, 3.4, -2.8, 6.4, 6, 0.3, PLUM)
    for (let i = 0; i < 8; i++) { const [a, b] = [(i / 8) * 6.283, ((i + 1) / 8) * 6.283]; q.triangles([[0, 14, 0], [Math.cos(a) * 5.4, 9.4, Math.sin(a) * 5.4], [Math.cos(b) * 5.4, 9.4, Math.sin(b) * 5.4]], i % 2 ? CREAM : RED); q.line([0, 14, 0], [Math.cos(a) * 5.4, 9.4, Math.sin(a) * 5.4], [Math.cos(b) * 5.4, 9.4, Math.sin(b) * 5.4]) } orb(q, 0, 14.4, 0, 0.7, GOLD, 8)
    for (let i = 0; i < 5; i++) { box(q, -2.6 + i * 1.1, 3.5, 1.6, 0.8, 0.5, 1.1, [GOLD, PINK, ICE][i % 3]); f.line([-2.6 + i * 1.1, 4, 2.2], [-1.8 + i * 1.1, 4, 2.2]) }
  }, 25, 0, -24, -0.5)
  s.wall(25, -24, 7, 6.4, 13, deg(-0.5))
  signs.push({ text: 'TICKETS', high: 1.5, ink: '#fff0d2', under: '#7d4f94', at: [25 + Math.sin(-0.5) * 3.7, 8.6, -24 + Math.cos(-0.5) * 3.7], turn: -0.5, most: 6 })
  s.act(25 + Math.sin(-0.5) * 6, -24 + Math.cos(-0.5) * 6, 6, 'E: look at a ticket', () => { sound.click(); say(pick(['“Admits one, to the last evening of all. Please keep it for next week”', 'On the back: “In case of a tomorrow, please return your chair”', 'It is numbered. You are the ' + now.nth.toLocaleString('en-US') + 'th last evening'])) })
  // a mailbox, and it is emptied when it says
  near.put((q) => { can(q, 0, 0, 0, 1.5, 0.6, INK, 14); can(q, 0, 0.6, 0, 1.25, 5, RED, 16); q.add(new T.SphereGeometry(1.35, 16, 8, 0, 6.283, 0, 1.57).scale(1, 0.7, 1).translate(0, 5.6, 0), RED, 40); can(q, 0, 5.3, 0, 1.42, 0.4, CREAM, 16); box(q, -0.8, 4.4, 1.1, 1.6, 0.35, 0.3, INK) }, -17.5, 0, -14, 0.5)
  s.wall(-17.5, -14, 2.8, 2.8, 6.4)
  signs.push({ text: 'COLLECTED THURSDAYS', high: 0.7, ink: '#3a2b4a', under: '#fdf0d2', at: [-17.5 + Math.sin(0.5) * 1.4, 2.9, -14 + Math.cos(0.5) * 1.4], turn: 0.5, most: 2.1 })
  s.act(-17.5 + Math.sin(0.5) * 4, -14 + Math.cos(0.5) * 4, 5, 'E: look at the mailbox', () => { sound.tock(0.5); say(past(story(), 'leaves') ? 'Everything in it gets the same postmark: NEXT THURSDAY. You have had a letter with that on it. So this is where T. mailed it' : 'Everything in it gets the same postmark: NEXT THURSDAY') })
  yield

  // ---------- the houses ----------
  const TOPS = ['step', 'steep', 'hat', 'steep', 'step'] as const
  const RING: [at: number, w: number, floors: number, shop?: boolean][] = [[13.5, 15, 4, true], [26, 23, 3], [39, 15, 5], [52, 23, 4], [65, 15, 3, true], [78, 22, 5], [104, 22, 4], [117, 15, 5], [130, 23, 3], [143, 14, 4],
    [-13.5, 15, 3, true], [-26, 23, 4], [-39, 15, 4, true], [-52, 23, 5], [-65, 15, 3], [-78, 21, 4], [-91, 15, 5], [-117, 15, 4], [-129, 23, 4], [-143, 14, 5]]
  const named: Record<string, string> = { 13.5: 'BREAD. TODAY’S, AND ONLY', '-13.5': 'EVERYTHING MUST GO. SO MUST WE', 65: 'TAILOR. READY BY FRIDAY, HA HA', '-39': 'LAST ORDERS (SINCE 1626)' }
  for (const [i, [a, w, floors, shop]] of RING.entries()) {
    const d = 22 + (i % 3) * 2
    const [x, z] = around(a, DOORS + d / 2)
    const turn = a * RAD + Math.PI
    ;(a > 0 ? right : left).put(house({ w, d, floors, wall: WALLS[(i * 3) % 8], roof: ROOFS[(i * 2) % 5], top: TOPS[i % 5], seed: i * 7 + 2, rich: true, shop }), x, 0.05, z, turn)
    s.wall(x, z, w + 0.6, d, floors * 11 + 10, deg(turn))
    if (named[a]) { const [u, v] = around(a, DOORS - 0.7); signs.push({ text: named[a], high: 1.5, ink: '#fff0d2', under: '#3a2b4a', at: [u, 12.7, v], turn, most: 14 }) }
    if (i % 4 === 3) yield
  }
  // those behind stand on ground that was built up, to see over the first ones
  for (let a = -165; a <= 180; a += 15) {
    if (Math.abs(a) < 20 || Math.abs(a - 91) < 8 || Math.abs(a + 104) < 8) continue
    const n = Math.abs(a * 7) % 11
    const [x, z] = around(a + (n % 3) - 1, 141)
    const p = a > 0 ? right : left
    p.put((q) => box(q, -16, 0, -14, 32, 9, 28, paint('#d8b795'), true, CREAM), x, 0, z, a * RAD + Math.PI)
    p.put(house({ w: 19 + (n % 4) * 2, d: 22, floors: 4 + (n % 3), wall: WALLS[n % 8], roof: ROOFS[(n + 1) % 5], top: TOPS[n % 5], seed: n + 300 + a, rich: false }), x, 8.9, z, a * RAD + Math.PI)
  }
  yield
  for (let a = -172; a <= 180; a += 11) {
    if (Math.abs(a) < 26) continue
    const n = Math.abs(a * 5) % 13
    const [x, z] = around(a, 182 + (n % 3) * 5)
    far.put((q) => box(q, -20, 0, -18, 40, 24, 36, paint('#b99a8c'), true, paint('#9ab488')), x, 0, z, a * RAD + Math.PI)
    far.put(house({ w: 20 + (n % 5) * 2, d: 24, floors: 5 + (n % 4), wall: WALLS[(n * 3) % 8], roof: ROOFS[n % 5], top: TOPS[(n + 2) % 5], seed: n + 700 + a, rich: false }), x, 23.9, z, a * RAD + Math.PI)
  }
  // and a few towers of people who wanted to be sure
  for (const [a, r, h, c] of [[62, 232, 128, 3], [-68, 238, 142, 0], [118, 226, 116, 4], [-134, 240, 134, 1]] as const) far.put((q, f) => { can(q, 0, 0, 0, 14, 20, paint('#b99a8c'), 14, 12); can(q, 0, 20, 0, 10, h - 30, paint(WALLS[c]), 14, 8.4); can(q, 0, h - 10, 0, 11, 9, CREAM, 14); for (let i = 0; i < 10; i++) { const b = (i / 10) * 6.283; box(q, Math.cos(b) * 11 - 0.9, h - 8, Math.sin(b) * 11 - 0.9, 1.8, 5, 1.8, PANE) } q.add(new T.ConeGeometry(13, 26, 14).translate(0, h + 12, 0), paint(ROOFS[c]), 30); orb(q, 0, h + 26, 0, 1.6, GOLD, 8); for (let i = 1; i < 5; i++) f.line(...ring(14, 9.8 - i * 0.3).map(([x, z]): Corner => [x, 20 + (i * (h - 30)) / 5, z])) }, ...((): [number, number, number] => { const [x, z] = around(a, r); return [x, 0, z] })())
  yield

  // ---------- the hall ----------
  hall.put((q, f) => {
    const [w, d, y] = [HALL.w, HALL.d, HALL.y]
    const stone = made('ashlar', '#f1dcb9', { size: 2.5, wear: 1 })
    box(q, -w / 2 - 2, 0, -d / 2, w + 4, y, d + 8, stone, true, CREAM)
    for (let i = 0; i < 7; i++) box(q, -w / 2 + 6, 0, d / 2 + 8 + i * 1.6, w - 12, (y * (7 - i)) / 7.5, 1.6, CREAM, true, i % 2 ? CREAM : paint('#f3e0c0'))
    box(q, -w / 2, y, -d / 2, w, 32, d, stone, true, CREAM)
    for (let i = 0; i < 8; i++) { const x = -w / 2 + 5 + (i * (w - 10)) / 7; can(q, x, y, d / 2 + 4.6, 2, 1.4, CREAM, 14); can(q, x, y + 1.4, d / 2 + 4.6, 1.6, 24, WHITE, 14, 1.35); for (let j = 0; j < 7; j++) can(q, x, y + 4 + j * 3, d / 2 + 4.6, 1.6 - j * 0.03, 0.5, j % 2 ? TEAL : GOLD, 14); can(q, x, y + 25.4, d / 2 + 4.6, 1.5, 1.6, GOLD, 14, 2.2) }
    box(q, -w / 2 - 1, y + 27, d / 2, w + 2, 10.4, 7.4, stone, true, CREAM); box(q, -w / 2 - 2, y + 37.4, -d / 2 - 1, w + 4, 1.6, d + 10, CREAM)
    // doors that are open, as they have nothing left in there
    for (const x of [-24, 0, 24]) { box(q, x - 5, y, d / 2, 10, 17, 0.5, DARK); poly(q, [[x - 4, y, d / 2 + 0.56], [x + 4, y, d / 2 + 0.56], [x + 4, y + 16, d / 2 + 0.56], [x - 4, y + 16, d / 2 + 0.56]], PANE); f.line([x, y, d / 2 + 0.6], [x, y + 16, d / 2 + 0.6]) }
    for (const x of [-12, 12, -35, 35]) pane(q, f, x, y + 5, d / 2, 6, 12, true, null, null)
    const p: Corner[] = [[-w / 2 - 2, y + 39, d / 2 + 8], [w / 2 + 2, y + 39, d / 2 + 8], [0, y + 54, d / 2 + 8]]; const r: Corner[] = p.map(([a, b]) => [a, b, -d / 2 - 1]); poly(q, p, made('plaster', '#e6896b', { size: 3 })); poly(q, r, CREAM); const tile = made('tiles', '#4f4b80', { size: 2 }); q.triangles([p[0], p[2], r[2], p[0], r[2], r[0], p[1], p[2], r[2], p[1], r[2], r[1]], tile); q.line(p[0], r[0], r[2], p[2]); q.line(p[1], r[1], r[2])
    // the tower, which has the clock
    box(q, -13, y + 40, -13, 26, 66, 26, stone, true, CREAM); for (const v of [60, 76]) for (const k of [-1, 1]) pane(q, f, k * 7.4, y + v - 13, 13, 3, 7, true, null, null)
    box(q, -14.5, y + 82, -14.5, 29, 2, 29, CREAM); box(q, -14.5, y + 106, -14.5, 29, 2.2, 29, CREAM)
    q.add(new T.CylinderGeometry(10.4, 10.4, 1, 40).rotateX(Math.PI / 2).translate(0, y + 94.6, 13.2), GOLD, 40); q.add(new T.CylinderGeometry(9.2, 9.2, 1.4, 40).rotateX(Math.PI / 2).translate(0, y + 94.6, 13.2), WHITE, 40)
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; const at = (k: number): Corner => [Math.sin(a) * k, y + 94.6 + Math.cos(a) * k, 13.98]; q.line(at(7.4), at(8.7)); if (i % 3 === 0) box(q, at(8)[0] - 0.4, at(8)[1] - 0.4, 13.9, 0.8, 0.8, 0.2, INK) }
    for (const [a, b] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) can(q, a, y + 108, b, 1.4, 16, WHITE, 10); box(q, -14, y + 124, -14, 28, 2, 28, CREAM)
    q.add(new T.LatheGeometry([[0, 9], [1.6, 8.8], [2.6, 6], [3.2, 3], [4.6, 0.6], [4.4, 0]].map(([a, b]) => new T.Vector2(a, b)), 18).translate(0, y + 111, 0), BRASS, 40); bar(q, [0, y + 119, 0], [0, y + 124, 0], 0.7, DARK)
    q.add(new T.ConeGeometry(20.5, 40, 4).rotateY(Math.PI / 4).translate(0, y + 146, 0), tile, 30); orb(q, 0, y + 167, 0, 1.8, GOLD, 10); bar(q, [0, y + 168, 0], [0, y + 176, 0], 0.4, DARK); poly(q, [[0, y + 176, 0], [7, y + 174, 0], [0, y + 171.6, 0]], RED)
  }, 0, 0, HALL.z)
  s.wall(0, HALL.z, HALL.w, HALL.d, 60)
  s.floors.push({ x: 0, z: HALL.z + HALL.d / 2 + 4, w: HALL.w + 3, d: 8, turn: 0, y: HALL.y }, { x: 0, z: HALL.z + HALL.d / 2 + 13.6, w: HALL.w - 12, d: 11.4, turn: 0, y: HALL.y / 2, slope: -HALL.y / 11.4 })
  for (let i = 0; i < 8; i++) s.wall(-HALL.w / 2 + 5 + (i * (HALL.w - 10)) / 7, HALL.z + HALL.d / 2 + 4.6, 3.6, 3.6, 32)
  const [porch, sill] = [HALL.z + HALL.d / 2 + 3, HALL.y]
  // the committee's table: a gavel, a bell, a jug of water, and a calendar with one day left on it
  hall.put((q) => { box(q, -5, 0, -1.4, 10, 3, 2.8, made('planks', '#8f5a3c'), true, WOOD); poly(q, [[-5.1, 3.05, 1.45], [5.1, 3.05, 1.45], [5.1, 1.2, 1.5], [-5.1, 1.2, 1.5]], RED); box(q, -3.6, 3.05, -0.4, 1, 0.3, 1, DARK); bar(q, [-3.1, 3.7, 0.1], [-1.7, 3.6, 0.6], 0.2, WOOD); box(q, -3.5, 3.4, -0.2, 0.9, 0.6, 0.6, WOOD); can(q, 3.4, 3, 0, 0.5, 1.4, ICE, 10, 0.4); box(q, -0.9, 3, -0.3, 1.8, 2, 0.3, WHITE); box(q, -0.9, 4.6, -0.05, 1.8, 0.4, 0.1, RED) }, 12, sill, porch, 0)
  s.wall(12, porch, 10, 2.8, 9)
  signs.push({ text: 'THU', high: 0.9, ink: '#d9483b', at: [12, sill + 3.8, porch + 0.06] }, { text: 'COMMITTEE FOR THE END', high: 4.6, ink: '#fff0d2', at: [0, sill + 44.4, HALL.z + HALL.d / 2 + 8.1], most: 40 })
  yield

  // the clock: two hands that get there once a week, and what they mean in words
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 128 })
  const pen = c.getContext('2d')!
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const face = still(new T.MeshBasicMaterial({ map }))
  face.addEventListener('dispose', () => map.dispose())
  const board = new T.Mesh(new T.PlaneGeometry(58, 7.25), face)
  board.position.set(0, sill + 32.2, HALL.z + HALL.d / 2 + 7.5)
  s.root.add(board)
  let shown = ''
  const write = (text: string) => {
    if (text === shown) return
    shown = text
    pen.fillStyle = '#2a1d3a'; pen.fillRect(0, 0, 1024, 128)
    Object.assign(pen, { fillStyle: isThursday() ? '#cdf0fa' : '#ffc93f', textAlign: 'center', textBaseline: 'middle' })
    pen.font = `800 88px ${getComputedStyle(document.body).fontFamily}`
    pen.fillText(text, 512, 68, 980)
    map.needsUpdate = true
  }
  const hands = [[0.9, 6], [0.6, 8]].map(([wide, long]) => { const g = lit((q) => q.prism([[-wide / 2, 0.6], [wide / 2, 0.6], [wide / 4, -long], [-wide / 4, -long]], -0.1, 0.1, INK)); g.children.forEach((o) => (o.rotation.x = Math.PI / 2)); g.position.set(0, sill + 94.6, HALL.z + 14.2); s.root.add(g); return g })

  // ---------- every date there has been ----------
  const [ox, oz] = around(-157, 71)
  const oy = -157 * RAD + Math.PI
  hall.put((q, f) => {
    for (const x of [-11, 11]) can(q, x, 0, -0.6, 0.6, 19, WOOD, 8); box(q, -12, 3, -0.4, 24, 15, 0.8, paint('#3d5a58'), true, WOOD); box(q, -12.6, 2.4, -0.6, 25.2, 0.8, 1.4, WOOD); box(q, -12.6, 17.8, -0.6, 25.2, 0.8, 1.4, WOOD)
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const [x, y] = [-7.6 + j * 7.6, 16.2 - i * 2.2]; const o = ((i * 3 + j) % 4) * 0.14; q.line([x - 3.2, y - 0.3 + o, 0.5], [x + 3.2, y + 0.3 - o, 0.5]); f.line([x - 3.1, y - 0.1 + o, 0.5], [x + 3.2, y + 0.45 - o, 0.5]) }
    q.line([-11, 5, 0.5], [11, 5, 0.5])
  }, ox, 0, oz, oy)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const [x, y] = [-7.6 + j * 7.6, 16.2 - i * 2.2]; signs.push({ text: 'Thursday', high: 1.7, ink: '#fdf0d2', hand: true, at: [ox + Math.cos(oy) * x + Math.sin(oy) * 0.45, y, oz - Math.sin(oy) * x + Math.cos(oy) * 0.45], turn: oy, most: 6.2 }) }
  signs.push({ text: 'next Thursday', high: 2.6, ink: '#ffc93f', hand: true, at: [ox + Math.sin(oy) * 0.45, 4.6, oz + Math.cos(oy) * 0.45], turn: oy, most: 18 })
  s.wall(ox, oz, 25, 2, 19, deg(oy))
  s.act(ox + Math.sin(oy) * 6, oz + Math.cos(oy) * 6, 9, 'E: look at the dates', () => { sound.scratch(); say(`${now.nth.toLocaleString('en-US')} of them so far, all crossed out. The last one is still wet`) })
  yield

  // ---------- the stop of line 41 ----------
  const [px, pz] = around(150, 72)
  const pt = 150 * RAD + Math.PI
  hall.put((q, f) => { can(q, 0, 0, 0, 0.9, 0.5, INK, 12); can(q, 0, 0.5, 0, 0.28, 11, STEEL, 8); q.add(new T.CylinderGeometry(1.7, 1.7, 0.3, 20).rotateX(Math.PI / 2).translate(0, 11.6, 0), TEAL, 40); q.add(new T.CylinderGeometry(1.35, 1.35, 0.4, 20).rotateX(Math.PI / 2).translate(0, 11.6, 0), WHITE, 40); box(q, -1.1, 4.2, 0.2, 2.2, 3, 0.2, WHITE); for (let i = 0; i < 5; i++) f.line([-0.8, 6.6 - i * 0.45, 0.42], [0.8 - (i % 2) * 0.5, 6.6 - i * 0.45, 0.42]); box(q, 2.4, 1.6, -1, 7, 0.4, 1.8, WOOD); for (const x of [3, 8.6]) box(q, x, 0, -0.9, 0.4, 1.6, 1.6, STEEL) }, px, 0, pz, pt)
  signs.push({ text: '41', high: 1.6, ink: '#35a097', at: [px + Math.sin(pt) * 0.22, 11.6, pz + Math.cos(pt) * 0.22], turn: pt })
  s.wall(px, pz, 1.8, 1.8, 13)
  s.act(px + Math.sin(pt) * 3, pz + Math.cos(pt) * 3, 6, 'E: read the timetable', () => speak('A timetable, behind a pot plant', ['LINE 41. ROUND AND ROUND.', 'Stops here every Thursday, at midnight. Please wave, so that the driver can see you.', 'Under it somebody has written, very small: “We know.” And somebody else, smaller still: “Shh.”'], () => mark('timetable')))
  // which is why the plant is there
  hall.put((q) => { can(q, 0, 0, 0, 1, 1.8, RED, 12, 1.4); for (let i = 0; i < 9; i++) q.add(new T.SphereGeometry(1, 8, 6).scale(0.5, 1.6, 0.16).translate(0, 1.7, 0).rotateX(0.5 + (i % 3) * 0.2).rotateY(i * 0.7).translate(0, 1.9, 0), i % 2 ? paint('#5f9f5a') : TEAL, 40) }, px + Math.sin(pt) * 1.6 - Math.cos(pt) * 1.6, 0, pz + Math.cos(pt) * 1.6 + Math.sin(pt) * 1.6)

  // ---------- the band ----------
  const [bx, bz] = around(-90, 69)
  const stageTurn = Math.PI / 2
  left.put((q, f) => {
    box(q, -14, 0, -7, 28, 2.1, 14, made('planks', '#b8653f', { size: 1.5 }), true, made('planks', '#d99560', { size: 1.5 })); for (let i = 0; i < 9; i++) poly(q, [[-13.5 + i * 3, 2, 7.1], [-10.5 + i * 3, 2, 7.1], [-12 + i * 3, 0.5, 7.1]], LAMPS[i % 5])
    // a shell at the back of them, so that it carries
    const n = 12
    const rim = (i: number, k: number): Corner => { const a = (i / n) * Math.PI; return [Math.cos(a) * 13 * k, 2.1 + Math.sin(a) * 17 * k, -6.4 + (k - 0.2) * 5] }
    for (let i = 0; i < n; i++) { q.triangles([rim(i, 0.05), rim(i, 1), rim(i + 1, 1), rim(i, 0.05), rim(i + 1, 1), rim(i + 1, 0.05)], i % 2 ? CREAM : PINK); q.line(rim(i, 1), rim(i + 1, 1)); f.line(rim(i, 0.05), rim(i, 1)); orb(q, ...rim(i, 1.03), 0.5, GOLD, 6) }
    box(q, 7, 2.1, -4, 4, 5.4, 2.6, DARK); for (let i = 0; i < 7; i++) box(q, 7.3 + i * 0.5, 4.5, -1.4, 0.44, 0.2, 1, i % 2 ? INK : WHITE, false)
  }, bx, 0, bz, stageTurn)
  // one step, for whoever feels like it: it is the last evening, after all
  s.floors.push({ x: bx, z: bz, w: 28, d: 14, turn: deg(stageTurn), y: 2.1 }); s.wall(bx - 6, bz, 27, 2, 20, deg(stageTurn)); const [kx, kz] = [bx - 2.2, bz - 9]; s.wall(kx, kz, 4.4, 4, 6, deg(stageTurn))
  signs.push({ text: 'THE LAST BAND', high: 2.4, ink: '#fff0d2', under: '#d9483b', at: [bx + 5.6, 21.6, bz], turn: stageTurn, most: 18 })
  const band = (['horn', 'cuttle', 'tower', 'toad'] as Shape[]).map((shape, i) => { const [x, z] = [bx + 3 - (i % 2) * 3, bz + 10 - i * 5]; const f = s.someone('The last band', shape, ['#f0b48a', '#b7a4e0', '#e6d8b0', '#8fc07a'][i], ['#d9483b', '#3a2b4a'][i % 2], x, z, 0, ['This one is called “The Last One”. So was the one before', 'We know two hundred songs, and every one of them is a last dance'], -Math.PI / 2); f.alien.root.position.y = 2.1; return f })
  yield

  // ---------- what there is to do ----------
  /** Something on the square, close to the houses, that looks at the middle. */
  const place = (a: number, r: number, wide: number, deep: number, high: number, draw: Draw, p = a > 0 ? right : left) => { const [x, z] = around(a, r); const turn = a * RAD + Math.PI; p.put(draw, x, 0, z, turn); if (wide) s.wall(x, z, wide, deep, high, deg(turn)); return { x, z, turn, at: (u: number, v: number): [number, number] => [x + Math.cos(turn) * u + Math.sin(turn) * v, z - Math.sin(turn) * u + Math.cos(turn) * v] } }
  const heap = place(91, 97, 15, 8, 8, (q) => {
    const r = dice(17)
    for (let i = 0; i < 22; i++) { const [x, z, y] = [(r() - 0.5) * 13, (r() - 0.7) * 7, r() < 0.4 ? 2.4 : 0]; const w = 1.6 + r() * 2.4; box(q, x - w / 2, y, z - w / 2, w, 1.4 + r() * 1.8, w * 0.8, i % 3 ? made('planks', '#c9955f') : LAMPS[i % 5], true, WOOD) }
    can(q, -4, 4.4, -1, 0.5, 4, BRASS, 8, 0.2); q.add(new T.ConeGeometry(1.7, 2, 12, 1, true).translate(-4, 9, -1), PINK, 40) // a lamp
    q.add(new T.TorusGeometry(1.7, 0.5, 8, 18).translate(3.4, 6, -0.6), BRASS, 50); q.add(new T.CylinderGeometry(1.9, 0.5, 3, 14, 1, true).translate(5, 8, -0.6), BRASS, 50) // a tuba
    q.add(new T.CylinderGeometry(2.6, 2, 2, 18, 1, true).scale(1.5, 1, 1).translate(0, 5.4, -2), WHITE, 40) // a bath
    box(q, -1.2, 3.8, 1, 2.4, 3.4, 0.3, GOLD); box(q, -0.9, 4.1, 1.2, 1.8, 2.8, 0.2, paint('#8fc0e0')); orb(q, 5.6, 3.8, 2.4, 1, RED, 10); bar(q, [5.6, 4, 2.4], [7, 5, 2.4], 0.4, RED) // a cow, by nobody in particular, and the good kettle
  })
  signs.push({ text: 'TAKE IT. PLEASE', high: 2.4, ink: '#d9483b', under: '#fdf0d2', hand: true, at: [heap.at(0, 0.6)[0], 12.4, heap.at(0, 0.6)[1]], turn: heap.turn, most: 14 })
  right.put((q) => { for (const x of [-5, 5]) can(q, x, 0, 0, 0.3, 11.4, WOOD, 6) }, ...((): [number, number, number, number] => { const [x, z] = heap.at(0, 0.2); return [x, 0, z, heap.turn] })())
  s.act(...heap.at(-4, 7), 5, () => (isThursday() ? 'E: help look for the kettle' : 'E: take something'), () => { sound.serve('rustle'); say(isThursday() ? pick(['It is under the bath. It always is', 'You find four kettles. Nobody can say which was the good one', 'Somebody shakes your hand, and asks whether that is their watch']) : pick(TAKEN)) })
  s.act(...heap.at(5, 7), 5, () => (isThursday() ? 'Everybody wants their own things back' : 'E: give something away'), () => { if (isThursday()) return say('“Yours is over there,” they say, “by the lamp. We kept it nice”'); ask('What do you leave?', ['There is still room on the heap, next to the tuba.'], LEFT.map((l) => l[0]), (n) => { sound.coin(); mark('given'); say(LEFT[n][1]) }) })

  const booth = place(-104, 95, 9, 5, 12, (q, f) => { box(q, -4.4, 0, -2, 8.8, 3.6, 4, made('planks', '#4f8f8a'), true, CREAM); for (const x of [-4.3, 3.7]) box(q, x, 3.6, 1.2, 0.6, 7, 0.6, CREAM); box(q, -4.4, 3.6, -2, 8.8, 7, 0.4, PLUM); box(q, -5, 10.6, -2.4, 10, 2.6, 4.8, RED, true, CREAM); for (let i = 0; i < 8; i++) { const x = -5 + i * 1.25; poly(q, [[x, 10.6, 2.5], [x + 1.25, 10.6, 2.5], [x + 0.62, 9.4, 2.6]], i % 2 ? CREAM : GOLD) } can(q, 2.6, 3.6, 0.8, 0.6, 0.4, INK, 10); can(q, 2.6, 4, 0.8, 0.25, 0.9, WOOD, 8); f.line([-3, 3.65, 0.6], [-1, 3.65, 0.6]) })
  signs.push({ text: 'FORGIVEN WHILE YOU WAIT', high: 1.6, ink: '#fff0d2', at: [booth.at(0, 2.5)[0], 12, booth.at(0, 2.5)[1]], turn: booth.turn, most: 9.2 })
  const forgive = () => ask('Nan Tuppence', [pick(LINES['Nan Tuppence'][isThursday() ? 'thu' : 'wed']), 'No names, no details, and next, please. What was it?'], FORGIVEN.map((l) => l[0]), (n) => { sound.tock(1); mark('forgiven'); say(FORGIVEN[n][1]) })
  s.act(...booth.at(2, 5.5), 5, 'E: be forgiven', forgive)

  const cake = place(15.5, 74, 7, 7, 13, (q) => { can(q, 0, 0, 0, 3.4, 2.4, WHITE, 24); for (const [r, y, h, k] of [[3.1, 2.4, 3, PINK], [2.3, 5.4, 2.6, CREAM], [1.5, 8, 2.2, PINK]] as const) { can(q, 0, y, 0, r, h, k, 24); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; orb(q, Math.cos(a) * r, y + h, Math.sin(a) * r, r * 0.17, WHITE, 6) } } for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; can(q, Math.cos(a) * 0.8, 10.2, Math.sin(a) * 0.8, 0.12, 1.4, TEAL, 6); orb(q, Math.cos(a) * 0.8, 11.8, Math.sin(a) * 0.8, 0.2, GOLD, 5, 1.6) } })
  signs.push({ text: 'Sorry about everything', high: 1, ink: '#d9483b', hand: true, at: [cake.at(0, 3.16)[0], 4, cake.at(0, 3.16)[1]], turn: cake.turn, most: 4.2 })
  s.act(...cake.at(0, 6), 5, 'E: have a piece of cake', () => { sound.munch(); say(isThursday() ? 'It is just as good on Thursdays. Nobody has ever stayed up to find out' : pick(['Nobody counts anything on a last evening. You have a second one', 'It tastes of lemon, and of nothing to do tomorrow', 'There is a ring in it. The baker says that she wondered where that was, and to keep it. You give it back'])) })

  const book = place(-15.5, 74, 4.4, 3, 5, (q, f) => { box(q, -0.5, 0, -0.5, 1, 3.2, 1, WOOD); box(q, -2, 3.2, -1.1, 4, 0.3, 2.4, DARK); for (const k of [-1, 1]) { box(q, k > 0 ? 0.05 : -1.75, 3.5, -0.9, 1.7, 0.5, 2, WHITE); for (let i = 0; i < 5; i++) f.line([k * 0.3, 4.03, -0.6 + i * 0.32], [k * 1.5, 4.03, -0.6 + i * 0.32]) } })
  s.act(...book.at(0, 4), 5, 'E: read the goodbye book', () => { sound.serve('scribble'); say(pick(['“Goodbye, all of you. You were the best neighbors I ever had.” It is signed by the same hand on every page', '“If I had known, I would have done this much sooner. – H.” Under it: “You did. Last week. – M.”', '“Dear world, thank you for having me.” Somebody has put a small tick next to it'])) })

  const scope = place(39, 74, 3, 3, 8, (q) => { for (let i = 0; i < 3; i++) { const a = i * 2.09; bar(q, [0, 5, 0], [Math.sin(a) * 2.2, 0, Math.cos(a) * 2.2], 0.3, WOOD) } bar(q, [0, 4.4, -1.9], [0, 8, 4], 1.1, BRASS); bar(q, [0, 7.7, 3.5], [0, 8.6, 5], 1.6, BRASS); orb(q, 0, 5.2, 0, 0.6, DARK, 8) })
  s.act(...scope.at(0, -4.5), 5, 'E: look through the telescope', () => { sound.click(); say(isThursday() ? 'Nothing. It has gone around the corner. It will be back' : 'A light, very small and very blue. If you hold still, you can read the number on the front of it: 41') })

  const drinks = place(65, 74, 9, 3.6, 5, (q) => { box(q, -4.4, 2.8, -1.7, 8.8, 0.3, 3.4, WHITE); for (const k of [-1, 1]) poly(q, [[-4.4, 3, k * 1.72], [4.4, 3, k * 1.72], [4.4, 0.8, k * 1.8], [-4.4, 0.8, k * 1.8]], CREAM); for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j; i++) { const x = (i - (3 - j) / 2) * 0.95; can(q, x, 3.1 + j * 1.2, 0, 0.12, 0.6, ICE, 6); can(q, x, 3.7 + j * 1.2, 0, 0.16, 0.55, j % 2 ? PINK : GOLD, 8, 0.44) } })
  s.act(...drinks.at(0, 5), 5, () => (isThursday() ? 'E: have a glass of water' : 'E: raise a glass'), () => { if (isThursday()) { sound.pour(); return say('Everybody has a glass of water, and nobody says why') } sound.serve('cork'); s.later(0.4, () => sound.serve('gulp')); say(pick(['“To tomorrow!” somebody says. It goes quiet, and then they all laugh until they have to sit down', '“To you,” they say. They have never seen you before, and they mean it', 'It is taken from the top of the tower. Nothing falls. Everybody is a little proud of you'])) })
  yield

  // ---------- who is here ----------
  const says = (name: string) => [...LINES[name].wed]
  const folk = [
    s.someone('Obadiah, who gives it away', 'slack', '#cfc4c0', '#c65f45', ...heap.at(0, 8.4), 0, says('Obadiah, who gives it away'), heap.turn + Math.PI),
    s.someone('Nan Tuppence', 'pouch', '#e8b84a', '#8a4f7f', ...booth.at(-1.6, 5), 0, says('Nan Tuppence'), booth.turn + Math.PI),
    s.someone('Wendeline', 'moth', '#d8c2a0', '#7d4f94', ...around(13, 33), 0, says('Wendeline'), 13 * RAD),
    s.someone('Perpetua, in the chair', 'chair', '#a8683f', '#d9483b', 0, porch + 0.6, 0, says('Perpetua, in the chair'), Math.PI),
    s.someone('Ibbet, who worked it out', 'elf', '#c4d8a8', '#3f7f6a', ...scope.at(4.4, 1), 0, says('Ibbet, who worked it out'), scope.turn + Math.PI),
    s.someone('Somebody with a ticket', 'snail', '#c8b07a', '#4f7f9a', 12, -48, 4, says('Somebody with a ticket')),
  ]
  folk[3].alien.root.position.y = sill
  /** Where whoever isn't there just now is meanwhile. */
  const AWAY = -4000
  const driver = s.someone('Harold, line 41', 'hulk', '#d9a088', '#3f6f9a', 21, AWAY, 0, DRIVER, Math.PI)
  const shy = folk[2]
  const spot = { x: shy.x, z: shy.z, face: shy.alien.root.rotation.y }
  let dance: { left: number } | null = null
  const askHer = { hint: 'E: ask Wendeline to dance', do: () => {
    if (dance) return void (dance.left = 0)
    dance = { left: 26 }
    sound.coin()
    say('Wendeline: “Me? I was going to ask you! I have been going to ask you for an hour!”')
  } }
  folk[1].sells = { hint: 'E: be forgiven', do: forgive }
  const people = crowd(s, live, { seed: 41, many: 40 })
  const lap = (r: number, way: 1 | -1) => Array.from({ length: 28 }, (_, i): Corner => { const [x, z] = around((way * i * 360) / 28, r); return [x, 0.12, z] })
  people.walk(lap(55, 1), 13); people.walk(lap(59, -1), 12)
  people.walk([[-5, 0.12, 30], [-6, 0.12, -60], [-9, 0.12, -66], [5, 0.12, -66], [6, 0.12, -60], [7, 0.12, 30]], 14)
  for (const a of TABLE_AT) for (let i = 0; i < 3; i++) { const [x, z] = around(a + (i - 1) * 7.6, TABLES - 6.6); people.stand(x, 0.12, z, a * RAD) }
  for (let i = 0; i < 11; i++) { const [x, z] = around(-90 + (i - 5) * 5.4, 48 - (i % 2) * 2.4); if (Math.hypot(x - bx, z - bz) > 9) people.stand(x, 0.12, z, Math.PI / 2) }
  for (const [a, r, turn] of [[24, 72, 0], [21, 75, 2], [58, 74, 1], [71, 72, 4], [-24, 73, 2], [-29, 75, 5], [84, 88, 1], [-98, 87, 3], [118, 75, 1], [-116, 76, 0]]) { const [x, z] = around(a, r); people.stand(x, 0.06, z, a * RAD + turn * 0.2) }
  yield
  // those who live here, each with a chair
  const locals = REGULARS.map((r, n) => {
    const o = { who: -1, seat: live.add(posed(chair(LAMPS[(r.table + n) % 5]))), tall: 5 }
    o.who = live.add(later(() => { const { alien, scale } = stranger(4100 + n * 3, 4.5 + ((n * 7) % 5) * 0.32); o.tall = alien.high * scale; return caught(alien, scale, true) }))
    return o
  })
  yield

  // ---------- lanterns, from the tower to every house ----------
  const strings = [13.5, 39, 65, 104, 130, -13.5, -39, -65, -91, -117].map((a) => { const [x, z] = around(a, DOORS + 1); return [new T.Vector3(0, 86, HALL.z + 15), new T.Vector3(x, 40, z)] as const })
  const bulb = (q: Solid, dim: boolean) => strings.forEach(([a, b], i) => {
    const at = (u: number): Corner => [a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 21, a.z + (b.z - a.z) * u]
    if (dim) q.line(...Array.from({ length: 21 }, (_, j) => at(j / 20)))
    for (let j = 1; j < 14; j++) { const [x, y, z] = at(j / 14); const c = LAMPS[(i + j) % 5]; const r = dim ? 1 : 1.03; if ((i + j) % 2) { orb(q, x, y - 1.6, z, 1.1 * r, dim ? c.clone().lerp(PLUM, 0.35) : c, 9, 0.86) } else can(q, x, y - 2.7, z, 0.8 * r, 1.9 * r, dim ? c.clone().lerp(PLUM, 0.35) : c, 8, 0.95 * r); if (dim) can(q, x, y - 0.8, z, 0.4, 0.4, DARK, 6) }
  })
  far.put((q) => bulb(q, true))
  lights.put((q) => bulb(q, false))
  yield

  // ---------- the bus ----------
  const bus = new T.Group()
  new Pile().put(coach).build(bus, { dress: vivid(0.3) })
  letter(bus, [{ text: '41  ROUND AND ROUND', high: 1.3, ink: '#ffc93f', under: '#2a1d3a', at: [0, 9, -BUS.long / 2 - 0.4], turn: Math.PI, most: 6.4 }, ...[1, -1].map((k): Sign => ({ text: 'LINE 41. ROUND AND ROUND, SINCE BEFORE YOU ASKED', high: 1, ink: '#2a1d3a', at: [k * (BUS.wide / 2 + 0.36), 8.85, 2], turn: (k * Math.PI) / 2, most: 44 }))])
  const doorZ = -BUS.long / 2 + 9.9
  const leaf = lit((q) => { q.prism(rect(-0.15, -2.5, 0.3, 5), 1.8, 8, paint('#ffe08a')); q.prism(rect(-0.3, -2.7, 0.3, 5.4), 1.6, 8.2, INK) })
  leaf.position.set(BUS.wide / 2 + 0.2, 0, doorZ)
  bus.add(leaf)
  // it is only a comet while it is going fast
  const tail = lit((q) => { for (const [r, l, k] of [[9.5, 90, '#8fd8f2'], [6.6, 128, '#c3eefa'], [3.6, 164, '#ffffff']] as const) q.add(new T.ConeGeometry(r, l, 12, 1, true).rotateX(Math.PI / 2).translate(0, 8, l / 2), paint(k), 90); q.add(new T.SphereGeometry(12.5, 18, 12, 0, 6.283, 0, 1.75).rotateX(Math.PI / 2).translate(0, 8, 2), paint('#c3eefa'), 90) })
  const ball = lit((q) => q.add(new T.SphereGeometry(12.6, 18, 14).scale(1, 1, 1.25).translate(0, 8, -8), paint('#dff7ff'), 90))
  for (const o of [tail, ball]) o.traverse((o) => { if (o instanceof T.Mesh) (o.material as T.Material & { fog: boolean }).fog = false; if (o instanceof T.LineSegments) o.visible = false })
  bus.add(tail, ball)
  bus.traverse((o) => void (o.frustumCulled = false))
  bus.visible = false
  s.root.add(bus)
  /** Nobody walks through it while it stands there. */
  const stands = { x: BUS.x, z: BUS.z, w: BUS.long, d: BUS.wide, turn: 0, high: -1 }
  s.walls.push(stands)
  s.act(20, BUS.z + BUS.wide / 2 + 4, 5, () => (standsNow(now) && now.at < SHUTS - 2 ? 'E: get on?' : 'Nobody ever stands here. There is chalk on the ground: “please leave room”'), () => { if (standsNow(now)) say(pick(['You have one foot on the step. Behind you, the band has started to pack up, very slowly. You think you will stay for the next one', 'Harold: “Single or return? Oh, you’re with them.” He looks happy anyway'])) })
  yield

  // ---------- how the evening goes ----------
  let scene: { sky: T.Color; fog: T.Fog | null; sun: T.DirectionalLight | null; dome: T.HemisphereLight | null; was: T.Color[] } | null = null
  const [MORNING, BLUE] = [['#cfe3e6', '#fff4de', '#eef6ff', '#c8b89c'].map(paint), paint('#5f94c8')]
  const lay = () => {
    const root = s.root.parent
    if (scene || !(root instanceof T.Scene) || !(root.background instanceof T.Color)) return
    const [sun, dome] = [root.children.find((o) => o instanceof T.DirectionalLight) as T.DirectionalLight | undefined, root.children.find((o) => o instanceof T.HemisphereLight) as T.HemisphereLight | undefined]
    scene = { sky: root.background, fog: root.fog as T.Fog | null, sun: sun ?? null, dome: dome ?? null, was: [root.background, sun?.color, dome?.color, dome?.groundColor].map((o) => o?.clone() ?? new T.Color()) }
  }
  let was: { part: Part; second: number } | null = null
  const turn = (part: Part, first: boolean) => {
    const thu = part === 'bus' || part === 'after'
    for (const f of folk) { f.lines = [...(thu ? LINES[f.name].thu : LINES[f.name].wed)]; f.said = -1 }
    if (first) return
    if (part === 'count') say('The music stops. All over the square, people take somebody’s hand and look up')
    else if (part === 'bus') { sound.clang(14); mark('midnight'); say('Midnight') }
    else if (part === 'after') say('Somebody coughs. Somebody says: “Well”')
    else if (part === 'setting') say('A door opens. A chair comes out, with somebody under it. It is Wednesday')
    else sound.whistle()
  }
  let lights_: T.Group | null = null
  const me = () => eyes()
  s.own.over = () => sound.bar(null)
  s.turns.push((dt, t) => {
    const last = now
    now = today()
    lay()
    write(boardAt(now))
    if (!was || was.part !== now.part) turn(now.part, !was)
    const second = Math.ceil(now.left)
    if (was && now.part === 'count' && second !== was.second && second <= 10) sound.tock(1)
    was = { part: now.part, second }
    // the long hand takes the last hour of it, and the short one all of the evening
    const gone = Math.min(1, now.left ? 1 - now.left / 600 : 1)
    hands[0].rotation.z = (1 - gone) * 1.4; hands[1].rotation.z = (1 - gone) * Math.PI * 2

    // ---- the music ----
    const tune = now.part === 'party' && now.at < 375 ? SONG[Math.floor(now.at / 75) % SONG.length] : 1
    const off = Math.hypot(s.me.x - bx, s.me.z - bz)
    const loud = now.part === 'party' ? Math.max(0.12, 1 - off / 230) : 0
    sound.bar(loud ? { tune, near: loud, open: 1, crowd: 0.8 } : null)
    sound.crowd(now.part === 'party' ? 0.16 : now.part === 'count' ? 0.1 : 0.03, now.part === 'bus' && now.at < 6 ? 0.8 : 0)
    const beat = (now.at * TUNES[tune].bpm) / 60
    band.forEach((f, i) => { const on = now.part === 'party' ? 1 : 0; f.alien.root.position.y = 2.1 + Math.abs(Math.sin(beat * Math.PI * 0.5 + i)) * 0.4 * on; f.alien.root.rotation.z = Math.sin(beat * Math.PI * 0.5 + i) * 0.1 * on })

    // ---- those who live here ----
    REGULARS.forEach((r, n) => {
      const [p, o] = [regularAt(n, now), locals[n]]
      const hop = Math.abs(Math.sin(beat * Math.PI * 0.5 + r.pair)) * 0.42 * p.bob
      const step = p.walks ? 0.5 + 0.46 * Math.sin(now.week * 7 + n) : 0.5 + (p.bob ? 0.4 * Math.sin(beat * Math.PI * 0.5 + r.pair) : 0.05 * Math.sin(t * 1.6 + n))
      const floor = Math.hypot(p.x - MID.x, p.z - MID.z) < FLOOR ? 0.2 : 0.12
      live.set(o.who, p.x, floor + hop, p.z, p.yaw, p.gone ? 0 : 1, step, p.lean, Math.sin(beat * Math.PI * 0.5 + r.pair) * 0.09 * p.bob)
      if (p.chair === 'head') live.set(o.seat, p.x, floor + o.tall + 2.05 + Math.abs(Math.sin(now.week * 7 + n)) * 0.12, p.z, p.yaw, 1, 0, 0, Math.PI)
      else live.set(o.seat, r.seat[0], 0.12, r.seat[1], r.face, p.chair === 'home' ? 0 : 1)
    })

    // ---- whoever dances with one ----
    const w = me()
    shy.sells = now.part === 'party' ? askHer : undefined
    askHer.hint = dance ? 'E: thank Wendeline for the dance' : 'E: ask Wendeline to dance'
    if (dance) {
      const [x, z] = [w.x - Math.sin(w.yaw) * 4.2, w.z - Math.cos(w.yaw) * 4.2]
      const on = Math.hypot(w.x - MID.x, w.z - MID.z) < 50
      const k = 1 - Math.exp(-4 * dt)
      shy.x += (x - shy.x) * k; shy.z += (z - shy.z) * k
      shy.alien.root.position.set(shy.x, (Math.hypot(shy.x - MID.x, shy.z - MID.z) < FLOOR ? 0.2 : 0.1) + Math.abs(Math.sin(beat * Math.PI * 0.5)) * 0.5, shy.z)
      shy.talk = 0.3
      if ((dance.left -= dt) <= 0 || !on || now.part !== 'party') { const well = dance.left <= 0 || on; dance = null; if (well) mark('danced'); say(well ? 'Wendeline: “That was it. That was the one I wanted to have danced”' : 'Wendeline: “Oh. Well. There is always. No, there isn’t. Goodbye!”') }
    } else if (Math.hypot(shy.x - spot.x, shy.z - spot.z) > 0.05) {
      const k = 1 - Math.exp(-2.2 * dt)
      shy.x += (spot.x - shy.x) * k; shy.z += (spot.z - shy.z) * k
      shy.alien.root.position.set(shy.x, 0.12, shy.z)
      shy.alien.root.rotation.y = spot.face
    }

    // ---- line 41 ----
    const b = busAt(now)
    bus.visible = !!b
    stands.high = standsNow(now) || (now.part === 'bus' && now.at > STANDS - 2 && now.at < LEAVES) ? 18 : -1
    if (b) {
      // far away it is only a light, and a light doesn't get any smaller than that
      const away = Math.hypot(b.at[0] - w.x, b.at[1] - w.y, b.at[2] - w.z)
      bus.position.set(...b.at); bus.rotation.set(b.pitch, b.yaw, b.roll, 'YXZ')
      bus.scale.setScalar(Math.max(1, (away / 170) ** 0.88) * (now.part === 'count' ? Math.min(1, now.at / 3) : 1) || 0.001)
      tail.visible = b.tail > 0.01; tail.scale.set(0.35 + b.tail * 0.65, 0.35 + b.tail * 0.65, Math.max(0.02, b.tail) * (1 + 0.05 * Math.sin(t * 9)))
      tail.position.y = 8 * (1 - tail.scale.y)
      // nobody sees what it is until it is nearly there, or until it is on its way again
      ball.visible = now.part === 'count' ? now.left > 3 : now.at > LEAVES + 14
      for (const o of bus.children) if (o !== tail && o !== ball) o.visible = !ball.visible
      leaf.position.z = doorZ + b.door * 5.2
    }
    const there = standsNow(now) && now.at > STANDS + 2.5 && now.at < SHUTS
    if (there !== driver.z > AWAY) {
      driver.z = there ? BUS.z + BUS.wide / 2 + 1.6 : AWAY
      driver.alien.root.position.set(driver.x, 0.12, driver.z); driver.alien.root.rotation.y = Math.PI
      if (there) { sound.serve('steam'); say('It opens its door, with a hiss, and waits') } else if (now.part === 'bus') { sound.serve('steam'); say('Harold: “Nobody? No? Same time next week, then”') }
    }
    if (last.part === 'bus' && last.at < STANDS && now.at >= STANDS) sound.thump(10)

    // ---- and the light ----
    const day = now.part === 'after' ? 1 : now.part === 'bus' ? Math.max(0, (now.at - LEAVES) / (PARTS[3][1] - LEAVES)) : now.part === 'setting' ? 1 - Math.min(1, now.at / 40) : 0
    if (lights_) lights_.visible = day < 0.5
    if (scene) {
      const glow = b ? b.tail * Math.max(0, 1 - Math.hypot(b.at[0], b.at[2] - BUS.z) / 2600) : 0
      scene.sky.copy(scene.was[0]).lerp(MORNING[0], day).lerp(BLUE, glow * 0.5); scene.fog?.color.copy(scene.sky)
      scene.sun?.color.copy(scene.was[1]).lerp(MORNING[1], day).lerp(ICE, glow * 0.4)
      scene.dome?.color.copy(scene.was[2]).lerp(MORNING[2], day); scene.dome?.groundColor.copy(scene.was[3]).lerp(MORNING[3], day)
    }
  })
  // one stays on the square and on the field before it
  s.pushes.push((x, z, _, wide) => {
    const discs = [[MID.x, MID.z, DOORS + 20], [0, 16, 66]] as const
    const over = discs.map(([a, b, r]) => ({ a, b, r, by: Math.hypot(x - a, z - b) - (r - wide) }))
    if (over.some((o) => o.by <= 0)) return [x, z]
    const o = over.sort((a, b) => a.by - b.by)[0]
    const l = Math.hypot(x - o.a, z - o.b)
    return [o.a + ((x - o.a) / l) * (o.r - wide), o.b + ((z - o.b) / l) * (o.r - wide)]
  })
  yield

  ground.build(s.root, { shadow: false, dress: vivid(0.12), near: [60, 200] })
  yield
  for (const p of [square, near, right, left, hall]) { p.build(s.root, { dress: vivid(0.24), near: [60, 190] }); yield }
  far.build(s.root, { dress: vivid(0.16), strength: 0.7, far: [600, 2400] })
  lights_ = lights.build(s.root, { lit: true, strength: 0.4 })
  yield
  yield* countryside(s, (i, floors) => house({ w: 19 + (i % 3) * 3, d: 22, floors, wall: WALLS[(i * 3 + 1) % 8], roof: ROOFS[(i * 2 + 1) % 5], top: 'steep', seed: i + 1300, rich: false }))
  letter(s.root, signs)
  atDistance(s, live)
  yield
  large(s, 'thursday')
  yield* live.ready()
  live.build()
}
