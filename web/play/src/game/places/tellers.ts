/**
 * Whoever has a comic to tell stands where they are at home, on worlds that have no town of their own. Their story is in content/comics, and
 * when they tell it in rules/lore/tellers.ts. Fourth Car is drawn here for the game and for the comic.
 */
import { stranger } from '@/scene/people/aliens'
import { worm } from '@/engine/paint/clay'
import { tells, toldBy } from '@/state/learnt'
import { type Corner, Solid } from '@/engine/paint/solid'
import { pick, type Around, type Stage } from './towns'
import { letter, Pile, paint, say, type Draw } from '@/scene/kit/kit'
import { Mark } from '@/scene/kit/marks'

const [GREEN_IRON, IRON_DEEP, BRASS, INK, CREAM, DARKWOOD] = ['#4f7a58', '#33543f', '#e0a93a', '#2b2438', '#fff3dc', '#7a4a36']
export const [W, H, D] = [7.8, 12.6, 6.8]
/** Fourth Car, an elevator that goes for walks: a round-shouldered cage of brass and green iron, with the half moon over its doors that shows the floor. Its foot is at y 0, its doors look to +z. open: from 0 to 1. mood: how bright the half moon is, from 0, out, to 2. */
export function carMarks(m: Mark, { open = 0, floor = '4', glass = '#ffe2a4', dark = false, mood = 1 } = {}) {
  const [x, z] = [W / 2, D / 2]
  // the cage: iron at the foot, bars above it, and wood behind them
  m.box(-x + 0.3, 0, 0, 0.3, H, D - 0.6, DARKWOOD, true).box(x - 0.3, 0, 0, 0.3, H, D - 0.6, DARKWOOD, true).box(0, 0, -z + 0.3, W - 0.6, H, 0.3, DARKWOOD, true)
  for (const k of [-1, 1]) m.box(k * (x - 0.05), 0, 0, 0.3, 3.4, D - 0.8, GREEN_IRON, true).each(6, (i) => m.box(k * (x - 0.02), 3.4, -2.5 + i, 0.2, H - 3.4, 0.24, BRASS, true)).box(k * (x - 0.02), 7.6, 0, 0.34, 0.3, D - 0.8, BRASS, true)
  m.box(0, 0, -z + 0.05, W - 0.8, 3.4, 0.3, GREEN_IRON, true).each(7, (i) => m.box(-3 + i, 3.4, -z + 0.02, 0.24, H - 3.4, 0.2, BRASS, true)).box(0, 7.6, -z + 0.02, W - 0.8, 0.3, 0.34, BRASS, true)
  for (const k of [-1, 1]) for (const q of [-1, 1]) m.can(k * (x - 0.2), 0, q * (z - 0.2), 0.62, H, GREEN_IRON, 0.62, 14).orb(k * (x - 0.2), H + 0.5, q * (z - 0.2), 0.62, BRASS)
  m.box(0, 0, 0, W - 0.2, 0.4, D - 0.2, DARKWOOD, true)
  m.box(0, 0.4, -z + 0.6, W - 1, H - 0.8, 0.2, dark ? '#7a5648' : '#c98f62', true).box(0, 4.2, -z + 0.8, W - 1.4, 0.26, 0.3, BRASS, true)
  m.box(-x + 0.6, 0.4, 0, 0.2, H - 0.8, D - 0.8, dark ? '#6a4a40' : '#b8784f', true).box(x - 0.6, 0.4, 0, 0.2, H - 0.8, D - 0.8, dark ? '#6a4a40' : '#b8784f', true)
  // the front: two posts and a board over the doors
  for (const k of [-1, 1]) m.box(k * (x - 0.85), 0, z, 0.7, H, 0.5, GREEN_IRON, true).box(k * (x - 1.06), 0.2, z + 0.26, 0.14, 9.9, 0.12, BRASS, true)
  m.box(0, 10, z, W - 0.8, H - 10, 0.5, GREEN_IRON, true).box(0, 9.9, z + 0.2, W - 1.9, 0.2, 0.3, BRASS, true)
  for (const y of [0, H - 0.34]) m.box(0, y, 0, W + 0.5, 0.4, D + 0.6, IRON_DEEP, true)
  // a round roof, and the half moon stands in front of it
  m.orb(0, H, 0, 4.0, GREEN_IRON, 0.42, 0.84).each(5, (i) => { const a = (i - 2) * 0.62; m.bar([Math.sin(a) * 4.02, H + 0.06, Math.cos(a) * 3.34], [0, H + 1.72, 0], 0.16, BRASS) })
  const face = ['#8a8794', '#ffe2a0', '#fff8dc'][Math.min(2, Math.max(0, Math.round(mood)))]
  const half = (r: number): [number, number][] => Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * Math.PI) * r, 10.5 + Math.sin((i / 16) * Math.PI) * r])
  m.cut(half(3.3), z + 0.5, 0.5, BRASS)
  if (mood) m.sheen(half(2.85), z + 0.78, face); else m.cut(half(2.85), z + 0.7, 0.2, face)
  m.each(9, (i) => { const a = (i / 8) * Math.PI; m.bar([Math.cos(a) * 2.3, 10.5 + Math.sin(a) * 2.3, z + 0.9], [Math.cos(a) * 2.7, 10.5 + Math.sin(a) * 2.7, z + 0.9], 0.12, INK) })
  m.box(0, 10.2, z + 0.7, 6.9, 0.4, 0.7, BRASS, true)
  if (floor) m.word(floor, 0, 12.25, z + 0.95, 1.6, INK)
  // the doors
  const wide = 2.8 * (1 - open * 0.88)
  for (const k of [-1, 1]) {
    const mid = k * (2.8 - wide / 2)
    m.box(mid, 0.2, z - 0.12, wide, 9.8, 0.22, CREAM, true)
    if (wide > 1.6) { m.box(mid, 5.0, z + 0.02, 1.24, 3.5, 0.12, BRASS, true).shine(mid, 5.16, z + 0.08, 0.96, 3.18, 0.1, glass); for (const s of [-1, 1]) for (const y of [0.9, 2.6]) m.bar([mid - s * wide * 0.4, y, z + 0.08], [mid + s * wide * 0.4, y + 1.7, z + 0.08], 0.14, BRASS) }
    else m.box(k * (2.8 - wide + 0.06), 0.2, z + 0.04, 0.12, 9.8, 0.1, BRASS, true)
  }
  if (open < 0.5) m.box(0, 0.2, z + 0.02, 0.1, 9.8, 0.1, INK, true)
  // what it hung on
  m.can(0, H + 1.5, 0, 0.62, 0.6, BRASS, 0.4, 14).arch(0, H + 2.4, 0, 0.5, 0.17, BRASS, 0, 1)
}
/** Something with corners, put down at x, z and turned to whoever arrives. */
function put(s: Stage, x: number, z: number, y: number, what: (m: Mark, q: Solid) => void, ground = '#cfc6b4') {
  const lit = new Solid()
  let made: Mark | null = null
  const draw: Draw = (q) => { made = new Mark(q, lit, ground); what(made, q) }
  const high = s.high(x, z) + y
  new Pile().put(draw, x, high, z).build(s.root, { far: [400, 2000] })
  const shining = lit.arrays()
  if (shining.points.length) new Pile().put({ q: shining, fine: new Float32Array(0) }, x, high, z).build(s.root, { lit: true })
  const { blocks, signs } = made as unknown as Mark
  for (const b of blocks) s.walls.push({ x: b.x + x, z: b.z + z, w: b.w, d: b.d, high: high + b.high, turn: 0 })
  if (signs.length) letter(s.root, signs.map((o) => ({ ...o, at: [o.at[0] + x, o.at[1] + high, o.at[2] + z] })))
}

const fourth = (s: Stage, { sound }: Around) => {
  const [x, z] = [9, -20]
  put(s, x, z, 0.8, (m, q) => {
    carMarks(m)
    for (const g of worm([[0, H + 2.6, 0], [-0.1, H + 3.8, 0], [-1.2, H + 4.5, 0], [-2.9, H + 3.6, 0.2], [-4.4, H + 1.4, 0.3]], [0.17, 0.17], { sides: 8, steps: 30 })) q.add(g, paint('#8a8296'), 50)
  })
  s.walls.push({ x, z, w: W, d: D, high: s.high(x, z) + H, turn: 0 })
  s.act(x, z + D / 2 + 2, 7, () => (tells('Fourth Car') ? 'E: ask Fourth Car about somebody whom it gave a lift' : 'E: talk to Fourth Car'), () => { sound.beep(false); say(`Fourth Car: “${toldBy('Fourth Car') ?? pick(['I am going your way. I don\u2019t know yet which that is', 'After you. No. After you', 'I have been to a great many weddings. I wait outside, in case that somebody needs to leave'])}”`) })
}
const orlind = (s: Stage) => {
  const [x, z] = [10, -20]
  // two desks, face to face, and one lamp. Nobody sits at the other one
  put(s, x, z, 0, (m) => {
    for (const k of [-1, 1]) m.box(k * 3.1, 3.2, 0, 5.4, 0.4, 5.6, '#8a5a3c', true).box(k * 1.0, 0, 0, 0.5, 3.2, 5, DARKWOOD).box(k * 5.2, 0, 0, 0.5, 3.2, 5, DARKWOOD)
    m.can(0, 3.6, 0, 0.7, 0.2, BRASS, 0.7, 16).bar([0, 3.7, 0], [0.4, 5.6, 0], 0.16, BRASS).can(1.0, 5.2, 0, 1.0, 0.9, '#3f7f5a', 0.4, 18).glow(1.0, 5.15, 0, 0.5, '#fff0b0')
    m.box(-3.2, 3.6, 0.2, 2.4, 0.24, 3.2, '#fff6e0', true).box(-3.2, 0.1, 3.4, 1.8, 0.1, 4, '#fff6e0', true).can(7.4, 0, 0, 1.0, 2.3, DARKWOOD, 1.0, 14)
  })
  const o = stranger(1, { species: 'elf', size: 1.02, kind: 'adult' })
  const [ox, oz] = [x - 7.6, z]
  o.root.position.set(ox, s.high(ox, oz), oz)
  o.root.rotation.y = -Math.PI / 2
  o.feel('worried')
  s.root.add(o.root)
  s.folk.push({ alien: o, who: 'elf', name: 'Orlind', lines: ['It is being looked into', 'I keep the list. It was supposed to be for one evening', 'That desk is taken. He is late', 'One form for each. Two, if it is raining'], x: ox, z: oz, home: [ox, oz], roam: 0, to: [ox, oz], wait: 4, said: -1, talk: 0, pace: 0 })
}
const sill = (s: Stage) => {
  const [x, z] = [10, -20]
  // a table with a game on it that nobody has touched, and the log
  put(s, x, z, 0, (m) => {
    m.box(0, 3.0, 0, 8.4, 0.4, 5.2, '#8a5a3c', true)
    for (const i of [-1, 1]) for (const k of [-1, 1]) m.box(i * 3.7, 0, k * 2.1, 0.45, 3.0, 0.45, DARKWOOD)
    m.box(1.3, 3.4, 0, 4.0, 0.2, 4.0, DARKWOOD, true)
    for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) m.box(-0.3 + i * 0.64, 3.6, -1.6 + k * 0.64, 0.62, 0.05, 0.62, (i + k) % 2 ? '#6a4a40' : CREAM)
    for (const [i, k, white] of [[0, 1, 0], [2, 1, 0], [3, 2, 0], [5, 0, 0], [1, 4, 1], [4, 3, 1], [3, 4, 1], [5, 4, 1]]) m.can(-0.3 + i * 0.64, 3.65, -1.6 + k * 0.64, 0.25, 0.16, white ? '#fff6e0' : INK, 0.25, 14)
    m.box(-2.7, 3.4, 0.3, 2.2, 0.3, 3.0, '#4a5a80', true).box(-2.7, 3.7, 0.3, 2.0, 0.06, 2.8, '#fff6e0')
    m.can(-3.4, 3.4, -1.7, 0.4, 0.2, BRASS, 0.4, 14).can(-3.4, 3.6, -1.7, 0.16, 0.7, CREAM, 0.16, 10).glow(-3.4, 4.5, -1.7, 0.2, '#ffd070')
  })
  const o = stranger(4, { species: 'moth', size: 1.0, kind: 'adult' })
  const [ox, oz] = [x - 6.4, z]
  o.root.position.set(ox, s.high(ox, oz), oz)
  o.root.rotation.y = -Math.PI / 2
  s.root.add(o.root)
  s.folk.push({ alien: o, who: 'moth', name: 'Sill Vane', lines: ['I dust around them. Never under', 'White is thinking about it', 'It says here: nothing to report. Nine years of it. Those were the good ones', 'Somebody asked if they may finish the game. No'], x: ox, z: oz, home: [ox, oz], roam: 0, to: [ox, oz], wait: 4, said: -1, talk: 0, pace: 0 })
}
/** A beekeeper by the garden gate. The hives have been there since the night of the peace. */
const merrit = (s: Stage) => {
  const [x, z] = [10, -20]
  put(s, x, z, 0, (m) => {
    for (const [i, a] of [-3.6, 0.6, 4.8].entries()) m.box(a, 0, i % 2 ? -1.2 : 0, 3.4, 0.6, 3, DARKWOOD, true).box(a, 0.6, i % 2 ? -1.2 : 0, 2.8, 1.6, 2.6, '#e8b34a', true).box(a, 2.2, i % 2 ? -1.2 : 0, 2.8, 1.5, 2.6, '#f0c868', true).box(a, 3.7, i % 2 ? -1.2 : 0, 3.5, 0.35, 3.2, DARKWOOD, true).box(a, 1.0, (i % 2 ? -1.2 : 0) + 1.32, 1.3, 0.3, 0.1, INK)
    // a bench with honey on it
    m.box(-9.6, 1.5, -2.6, 4.6, 0.35, 1.6, '#8a5a3c', true).each(2, (i) => m.box(-11.4 + i * 3.6, 0, -2.6, 0.4, 1.5, 1.4, DARKWOOD)).each(3, (i) => m.can(-11 + i * 1.1, 1.85, -2.6, 0.42, 1.0, ['#f0a83a', '#e8902a', '#f6c04a'][i], 0.42, 12).can(-11 + i * 1.1, 2.85, -2.6, 0.46, 0.2, CREAM, 0.46, 12))
  })
  const o = stranger(6, { species: 'gill', size: 1.0, kind: 'adult' })
  const [ox, oz] = [x - 7.4, z + 1]
  o.root.position.set(ox, s.high(ox, oz), oz)
  o.root.rotation.y = -Math.PI / 2
  s.root.add(o.root)
  s.folk.push({ alien: o, who: 'gill', name: 'Merrit', lines: ['Knock first. They like that', 'We have the hill for sitting, and the garden for bees. It has worked out', 'Somebody asked once if they might build through here. We said no. They said thank you', 'There is soup. There is always soup'], x: ox, z: oz, home: [ox, oz], roam: 0, to: [ox, oz], wait: 4, said: -1, talk: 0, pace: 0 })
}
// It is larger than the others, and sits down
const [RUST, RUSTY, OLD, IRON, DARK, WHITE, LEAF] = ['#b8683f', '#9c5638', '#5f8f86', '#8a8494', '#5a3f44', '#fbf7ee', '#6f9f4a']
/** A round cat, asleep, wherever it is warm. */
export const cat = (m: Mark, [x, y, z]: Corner, k = 1) => {
  const [C, G] = ['#f4e6c8', '#8a7a8c']
  m.orb(x, y + 1.0 * k, z, 2.2 * k, C, 0.62, 0.86).orb(x + 1.1 * k, y + 1.7 * k, z - 0.2 * k, 1.2 * k, G, 0.5, 1.0).orb(x - 1.9 * k, y + 1.35 * k, z - 0.9 * k, 1.15 * k, C, 0.86).orb(x - 1.6 * k, y + 1.85 * k, z - 0.7 * k, 0.85 * k, G, 0.7)
  for (const s of [-1, 1]) m.bar([x - (1.9 + s * 0.6) * k, y + 2.0 * k, z - 0.8 * k], [x - (1.9 + s * 0.72) * k, y + 2.85 * k, z - 0.75 * k], 0.42 * k, G).bar([x - (1.9 + s * 0.62) * k, y + 1.5 * k, z - 1.95 * k], [x - (1.9 + s * 0.22) * k, y + 1.42 * k, z - 2.02 * k], 0.13 * k, INK)
  return m.bar([x + 2.0 * k, y + 0.5 * k, z], [x + 1.2 * k, y + 0.4 * k, z - 1.9 * k], 0.62 * k, G).bar([x + 1.2 * k, y + 0.4 * k, z - 1.9 * k], [x - 0.5 * k, y + 0.4 * k, z - 2.2 * k], 0.56 * k, G)
}
/** Leeks have come up in the dirt on its shoulder, in a row. */
export const leeks = (m: Mark, at: Corner[], k = 1) => { for (const [x, y, z] of at) { m.can(x, y, z, 0.46 * k, 1.5 * k, WHITE, 0.4 * k, 12).can(x, y + 1.4 * k, z, 0.42 * k, 0.8 * k, '#a8cc6a', 0.5 * k, 12); for (const [a, b, c] of [[-1.5, 2.2, 0.2], [1.5, 2.4, 0.1], [-0.7, 3.3, -0.3], [0.8, 3.5, 0.3], [0, 3.9, 0]]) m.bar([x + a * 0.2 * k, y + 2.0 * k, z], [x + a * 0.72 * k, y + (2.0 + b * 0.62) * k, z + c * k], 0.46 * k, LEAF).bar([x + a * 0.72 * k, y + (2.0 + b * 0.62) * k, z + c * k], [x + a * 1.25 * k, y + (2.0 + b * 0.72) * k, z + c * 1.6 * k], 0.3 * k, '#4f8a4a') } return m }
/** The same pen, but everything comes out k times as large, and turned around. */
const around = (m: Mark, k: number) => {
  const t = ([x, y, z]: Corner): Corner => [-x * k, y * k, -z * k]
  const p = {
    box: (x: number, y: number, z: number, w: number, h: number, d: number, color: string, walk = false) => (m.box(-x * k, y * k, -z * k, w * k, h * k, d * k, color, walk), p),
    can: (x: number, y: number, z: number, r: number, h: number, color: string, top = r, n = 16) => (m.can(-x * k, y * k, -z * k, r * k, h * k, color, top * k, n), p),
    orb: (x: number, y: number, z: number, r: number, color: string, flat = 1, long = 1) => (m.orb(-x * k, y * k, -z * k, r * k, color, flat, long), p),
    glow: (x: number, y: number, z: number, r: number, color: string) => (m.glow(-x * k, y * k, -z * k, r * k, color), p),
    bar: (a: Corner, b: Corner, thick: number, color: string) => (m.bar(t(a), t(b), thick * k, color), p),
    each: (n: number, what: (i: number) => void) => (m.each(n, what), p),
  }
  return p as unknown as Mark
}
/** Number One, as in the comic (tools/film/directions.ts): a round iron stove on legs with a pot lid on, one large lamp and one small one. It sits, and its front is at +z. */
export const sitting = (all: Mark) => {
  const m = around(all, 0.62)
  const hip = 4.6
  for (const k of [-1, 1]) {
    // its legs lie in front of it, and one sees the soles
    m.orb(k * 4.5, hip, 0, 3, IRON).bar([k * 4.5, hip, 0], [k * 5.6, 6.6, -10.4], 4.5, RUST).bar([k * 5.6, 6.6, -10.4], [k * 5.8, 3.2, -19], 4.0, RUSTY).orb(k * 5.6, 6.6, -10.4, 3, OLD)
    m.box(k * 5.8, 0, -20.4, 6.6, 9.4, 3, DARK).box(k * 5.8, 0.6, -22.1, 5.4, 8.2, 0.5, IRON, true)
    // the arms, and the hands on its knees
    m.orb(k * 10.2, hip + 12.2, 0, 3.3, OLD, 0.9).can(k * 8.6, hip + 10.6, 0, 1.4, 3.2, IRON, 1.4, 12).bar([k * 10.4, hip + 12.2, 0], [k * 12.6, 11.4, -3.6], 3.4, RUST).orb(k * 12.6, 11.4, -3.6, 2.3, OLD).bar([k * 12.6, 11.4, -3.6], [k * 7.4, 10.4, -8.8], 2.7, RUSTY).orb(k * 6.9, 10.2, -9.6, 2.0, IRON, 0.72)
    m.each(4, (i) => m.bar([k * (5.6 + i * 0.95), 10.4, -10.4], [k * (5.4 + i * 0.95), 9.2, -13.0], 0.8, IRON))
  }
  // the belly: round, with three hoops, an oven door and a grate
  m.can(0, hip - 1.8, 0, 6.6, 3.4, DARK, 7.4, 28).can(0, hip + 1.6, 0, 8, 7, RUST, 9.4, 32).can(0, hip + 8.6, 0, 9.4, 7, RUST, 8, 32).each(3, (i) => m.can(0, hip + [1.5, 8.1, 14.7][i], 0, [8.4, 9.75, 8.5][i], 1, RUSTY, [8.4, 9.75, 8.5][i], 32))
  m.box(0, hip + 9.4, -9.0, 8.4, 5, 1.8, OLD, true).box(0, hip + 9.9, -9.95, 7.2, 4, 0.2, '#6fa398', true).box(0, hip + 3.5, -8.7, 7.6, 3.6, 1.6, DARK, true).each(4, (i) => m.box(0, hip + 3.9 + i * 0.8, -9.55, 6.8, 0.34, 0.2, IRON, true))
  all.word('1', 0, (hip + 11.8) * 0.62, 10.1 * 0.62, 2.1, '#f4e6c8', { both: false })
  // the neck, the head with its lid, and two lamps, one of them from something smaller
  m.can(0, hip + 15.6, 0, 2.7, 2.2, IRON, 2.4, 18)
  const y = hip + 17.4
  m.can(0, y, 0, 5.4, 6, RUST, 5.8, 28).can(0, y - 0.1, 0, 5.8, 0.7, RUSTY, 5.8, 28).can(0, y + 6, 0, 7.4, 0.8, RUSTY, 7.4, 32).orb(0, y + 6.5, 0, 6.6, RUST, 0.36).can(0, y + 8.6, 0, 0.7, 0.8, IRON, 0.7, 12).orb(0, y + 9.7, 0, 1.2, DARK, 0.8)
  for (const [x, r] of [[-2.15, 1.75], [2.35, 1.1]] as const) { const z = -Math.sqrt(5.6 * 5.6 - x * x); m.orb(x, y + 3.6, z - 0.1, r + 0.42, INK, 1, 0.5).glow(x, y + 3.6, z - 0.35, r, '#ffd36a').orb(x, y + 3.6, z - 0.45 - r * 0.86, r * 0.34, INK) }
  for (const h of [0.95, 1.6]) for (let i = -5; i < 5; i++) { const [a, b] = [i * 0.13, (i + 1) * 0.13]; m.bar([Math.sin(a) * 5.55, y + h, -Math.cos(a) * 5.55], [Math.sin(b) * 5.55, y + h, -Math.cos(b) * 5.55], 0.26, INK) }
  // a stovepipe with a knee, leeks on one shoulder, and a cat on the other
  m.can(4.6, hip + 14.2, 3.4, 1.2, 5.2, IRON, 1.2, 16).bar([4.6, hip + 19, 3.4], [7.6, hip + 21.2, 3.6], 2.2, IRON).can(7.6, hip + 20.8, 3.6, 1.2, 3.4, IRON, 1.2, 16).can(7.6, hip + 24.9, 3.6, 2.3, 1.3, DARK, 0.3, 16)
  m.orb(-8.8, hip + 15, 0.4, 3.6, '#6a4a3c', 0.24, 0.7)
  leeks(m, [[-6.4, hip + 15.6, 0.2], [-8.2, hip + 15.7, 0.6], [-10, hip + 15.6, 0.2], [-11.6, hip + 14.8, 0.6]], 0.95)
  cat(m, [9.6, hip + 14.6, -0.6], 1.15)
}
const one = (s: Stage, { sound }: Around) => {
  const [x, z] = [11, -24]
  put(s, x, z, 0, sitting, '#8fae5a')
  s.act(x, z + 15, 8, () => (tells('Number One') ? 'E: ask Number One the way' : 'E: talk to Number One'), () => { sound.beep(false); say(`Number One: “${toldBy('Number One') ?? pick(['I would nod. There is a cat', 'Everybody asks why we sat down. There was a daisy. I have said so nine thousand times', 'Left or right. It is a good question. I had it from somebody'])}”`) })
}
/** By the world that they live on. */
export const TELLING: Record<string, (s: Stage, around: Around) => void> = { hum: fourth, linger: orlind, vesper: sill, hollin: merrit, fallow: one }
