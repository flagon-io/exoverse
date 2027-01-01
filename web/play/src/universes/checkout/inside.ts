/** Late Checkout, under construction: the lobby of a hotel of which one corridor is done, and that one doesn't stay where it is. The lights are on, since the electrician is still in. */
import * as T from 'three'
import { worksAt } from '@/rules/universes/works'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { still as still_ } from '@/scene/earth/land'
import { type Maker, pick } from '@/game/places/towns'
import { house, tube } from '@/scene/kit/exoparts'
import { box, type Draw, frame, paint, Pile, poly, say, sheet } from '@/scene/kit/kit'
import { barrier, BLACK, boards, buckets, can, CHALK, cloud, foreman, onWall, orb, PLANK, rod, round, sacks, SET, set, slab, STEEL, stripes } from '@/game/places/site'

const [WINE, BRASS, CREAM] = ['#7d2740', '#e0a93e', '#f6e6c8']
/** The lobby: half of how wide it is, its open front, its back wall, and how high that is. */
const [HALF, FRONT, BACK, HIGH] = [45, -58, -114, 27]
/** The doors in the back wall, and how wide and high they are. */
const DOORS = [-28, 0, 28]
const [WIDE, TALL] = [11, 12]
const LONG = 46
/** How long the corridor takes from one door to the next, in seconds. */
const TRIP = 5

/** Lies flat, from z to the back. */
const flat = (q: Solid, x: number, y: number, z: number, w: number, d: number, c: T.Color) => poly(q, [[x, y, z], [x + w, y, z], [x + w, y, z - d], [x, y, z - d]], c, false)
/** Wallpaper with stripes, wood up to the hip, from a to b along x. It looks to the front. */
function papered(q: Solid, f: Solid, a: number, b: number, low = 0, high = HIGH) {
  const [paper, stripe, wood, rail] = ['#3f7f73', '#377066', '#6d3f35', BRASS].map(paint)
  const from = Math.max(low, 6)
  sheet(q, a, low, 0, b - a, high - low, paper)
  for (let x = Math.ceil(a / 3) * 3; x + 1.5 <= b; x += 3) sheet(q, x, from, 0.05, 1.5, high - from - 1.6, stripe)
  if (low < 5) { box(q, a, 0, 0, b - a, 5.6, 0.3, wood); box(q, a, 5.6, 0, b - a, 0.5, 0.55, rail); for (let x = a + 0.7; x + 3 < b; x += 3.8) frame(f, x, 1, 0.33, 3, 3.6) }
  box(q, a, high - 1.6, 0, b - a, 1.6, 0.8, paint(CREAM))
}
/** All of a corridor, from its open end at z 0 to the back. */
const corridor: Draw = (q, f) => {
  const [w, d, h] = [WIDE - 0.6, LONG, TALL - 0.4]
  const [paper, stripe, wood, door, brass, carpet, lath] = ['#b8485a', '#a83e50', '#5e362f', '#efe0bd', BRASS, WINE, '#b98a58'].map(paint)
  box(q, -w / 2 - 0.6, 0.3, -d, w + 1.2, 0.5, d, paint('#4a3a44'))
  flat(q, -w / 2, 0.86, 0, w, d, wood)
  flat(q, -3.4, 0.92, 0, 6.8, d, carpet)
  for (let i = 0; i < 9; i++) { const z = -2.6 - i * 5; for (const [r, c, y] of [[1.7, brass, 0.97], [0.9, carpet, 1.02]] as const) poly(q, [[0, y, z + r], [r, y, z], [0, y, z - r], [-r, y, z]], c, false) }
  for (const k of [-1, 1]) {
    // the outside is plywood and laths, the inside is a good hotel
    box(q, k > 0 ? w / 2 : -w / 2 - 0.5, 0.8, -d, 0.5, h, d, PLANK)
    for (let i = 0; i < 6; i++) box(q, k > 0 ? w / 2 + 0.5 : -w / 2 - 1, 0.8, -1.8 - i * 8.6, 0.5, h + 0.4, 0.8, lath)
    const x = k * (w / 2 - 0.05)
    const at = (z: number, y: number, off = 0): Corner => [x - k * off, y, z]
    const quad = (z0: number, z1: number, y0: number, y1: number, c: T.Color, off = 0, inked = false) => poly(q, [at(z0, y0, off), at(z1, y0, off), at(z1, y1, off), at(z0, y1, off)], c, inked)
    quad(0, -d, 0.8, h + 0.8, paper)
    for (let i = 0; i < 15; i++) quad(-0.6 - i * 3, -2.1 - i * 3, 4.4, h, stripe, 0.05)
    quad(0, -d, 0.8, 4.2, wood, 0.08); quad(0, -d, 4.2, 4.6, brass, 0.12, true)
    for (let i = 0; i < 4; i++) {
      const z = -3 - i * 10.6
      quad(z, z - 5, 0.8, 9.4, paint('#4a2a26'), 0.18, true); quad(z - 0.5, z - 4.5, 0.8, 8.9, door, 0.26, true)
      for (const y of [1.8, 5.2]) { const p = [at(z - 1.1, y, 0.3), at(z - 3.9, y, 0.3), at(z - 3.9, y + 2.6, 0.3), at(z - 1.1, y + 2.6, 0.3)]; f.line(...p, p[0]) }
      orb(q, x - k * 0.5, 4.6, z - 4, 0.22, brass, 6)
      // a pair of shoes that somebody put out, and nobody came for
      if ((i * 2 + (k + 1) / 2) % 5 === 1) for (const o of [0, 0.7]) box(q, x - k * 1.4 - 0.5, 0.84, z - 1.6 - o, 1.1, 0.4, 0.45, BLACK)
    }
  }
  box(q, -w / 2 - 0.5, h + 0.8, -d, w + 1, 0.4, d, PLANK)
  // at its far end a picture of a corridor
  box(q, -w / 2, 0.8, -d, w, h, 0.4, paper); box(q, -3, 2.6, -d + 0.4, 6, 7, 0.3, brass)
  sheet(q, -2.5, 3.1, -d + 0.76, 5, 6, paint('#e8b9a0'))
  poly(q, [[-2.5, 3.1, -d + 0.82], [2.5, 3.1, -d + 0.82], [1, 4.9, -d + 0.82], [-1, 4.9, -d + 0.82]], carpet)
  for (const s of [1, 0.66, 0.4]) frame(q, -2.5 * s, 6.1 - 3 * s, -d + 0.86, 5 * s, 6 * s)
  for (const z of [-3, -d + 3]) for (const x of [-4.4, 4.4]) q.add(new T.CylinderGeometry(0.9, 0.9, 0.5, 14).rotateZ(Math.PI / 2).translate(x, 0.7, z), STEEL, 40)
}
const sofa = (c: string): Draw => (q) => {
  const [a, b] = [paint(c), paint(c).multiplyScalar(0.85)]
  box(q, -4.6, 0.5, -0.8, 9.2, 1.3, 2.8, b); box(q, -4.6, 0.5, -1.9, 9.2, 4.1, 1.1, a)
  for (const x of [-5.6, 4.6]) box(q, x, 0.5, -1.9, 1, 2.6, 4, a)
  for (const x of [-4.5, 0.1]) box(q, x, 1.8, -0.75, 4.4, 0.7, 2.7, a)
  for (const x of [-5.3, 4.9]) for (const z of [-1.5, 1.5]) box(q, x, 0, z - 0.2, 0.4, 0.5, 0.4, paint(BRASS))
}
const palm: Draw = (q) => {
  can(q, 0, 0, 0, 1.1, 2.4, paint(BRASS), 14, 1.4); can(q, 0, 2.3, 0, 1.25, 0.14, paint('#5a3a2c'), 14)
  rod(q, [0, 2.4, 0], [0.3, 6, 0], 0.4, paint('#8a6a45'))
  for (let i = 0; i < 9; i++) {
    const [c, s, r, y] = [Math.cos(i * 0.7), Math.sin(i * 0.7), 3 + (i % 3) * 0.6, 6 + (i % 2)]
    poly(q, [[0.3, y, 0], [c * r * 0.5 - s * 0.6, y + 1.3, s * r * 0.5 + c * 0.6], [c * r, y - 0.4, s * r], [c * r * 0.5 + s * 0.6, y + 1.3, s * r * 0.5 - c * 0.6]], paint(i % 2 ? '#3f8f5a' : '#5fae62'))
  }
}
/** What the night porter wears. Nobody has seen whoever is in it. */
const uniform: Draw = (q) => {
  const [coat, dark, brass] = [WINE, '#5c1b30', BRASS].map(paint)
  box(q, -1.2, 12.6, 0, 2.4, 0.4, 0.5, brass); rod(q, [0, 12.6, 0.7], [0, 11.6, 0.9], 0.2, STEEL)
  for (const k of [-1, 1]) {
    // four sleeves, and all of them are long
    for (const [y, l] of [[11, 7.4], [8.9, 6.4]]) {
      const [hand, cuff] = [y > 10 ? 4.4 : 3.6, y - l]
      poly(q, [[k * 2.2, y, 1.1], [k * 3.6, y - 0.6, 1.1], [k * hand, cuff, 1.1], [k * (hand - 1.1), cuff, 1.1]], dark)
      box(q, k * (hand - 0.55) - 0.65, cuff - 0.4, 0.9, 1.3, 0.5, 0.5, brass)
    }
  }
  poly(q, [[-1.8, 7, 1.2], [1.8, 7, 1.2], [2.5, 11.2, 1.2], [-2.5, 11.2, 1.2]], coat)
  poly(q, [[-2.7, 2.2, 1.2], [2.7, 2.2, 1.2], [1.8, 7, 1.2], [-1.8, 7, 1.2]], coat)
  poly(q, [[-0.8, 11.3, 1.28], [0, 9, 1.28], [0.8, 11.3, 1.28]], paint(CREAM))
  for (let i = 0; i < 6; i++) for (const x of [-0.55, 0.55]) orb(q, x, 8.4 - i, 1.34, 0.17, brass, 6)
  can(q, 0, 13.2, 1.2, 1.1, 1.3, coat, 14); can(q, 0, 13.4, 1.2, 1.13, 0.3, brass, 14)
}

export const checkout: Maker = (s, a) => {
  const w = worksAt('checkout')!
  const b = set(s, a, w, {
    sky: {
      bands: [['#5a4a86', 0.16], ['#3c3a78', 0.42], ['#2a2b61', 0.72], ['#1c1d47', 1]],
      until: (t) => 78 + 13 * Math.sin(t * 2 - 0.4) + 8 * Math.sin(t * 5 + 1),
      more: (q) => {
        // the rest of the town, asleep, and stars as far up as they go
        const [far, near, lamp, star] = ['#2b2a5c', '#1b1a3e', '#ffd27a', '#fff2c4'].map(paint)
        const k = (Math.PI * 2) / 84
        const pane = (t: number, y: number, wide: number, high: number, c: T.Color, off: number) => poly(q, [onWall(t, y, off), onWall(t + wide, y, off), onWall(t + wide, y + high, off), onWall(t, y + high, off)], c, false)
        for (let i = 0; i < 84; i++) { const h = 13 + ((i * 41) % 23); pane(i * k, 0, k, h, i % 2 ? far : near, 0.6); for (let j = 0; j < 3; j++) if ((i * 7 + j * 5) % 11 < 2) pane(i * k + k * (0.2 + j * 0.2), h - 5 - j * 2, 0.012, 2.6, lamp, 0.9) }
        for (let i = 0; i < 90; i++) {
          const [t, y, r] = [(i * 2.399) % 6.283, 40 + ((i * 53) % 34), 0.5 + (i % 4) * 0.22]
          if (y > 56 + 12 * Math.sin(t * 2 - 0.4)) continue
          const c = (u: number, v: number) => onWall(t + (u * r) / SET.r, y + v * r, 0.7)
          poly(q, [c(0, 1.6), c(-0.5, 0), c(0, -1.6), c(0.5, 0)], star, false); poly(q, [c(-1.6, 0), c(0, -0.5), c(1.6, 0), c(0, 0.5)], star, false)
        }
        // half a moon, as that was all of the yellow
        round(q, 0.62, 72, 14, paint('#ffe9a8'), { high: 73 })
        cloud(q, -0.6, 52, 10, paint('#4b4a88')); cloud(q, 1.7, 50, 12, paint('#4b4a88'))
      },
    },
    sign: [-40, -24, 0.66], lunch: [40, -20], painter: 0.86,
    cones: [[-14, -34], [15, -36], [-8, -52], [30, -48], [8, 4], [-25, -2]],
    crew: [
      foreman('One corridor is done. Where it is right now I couldn’t tell you', 'We ordered twelve doors. Thirteen came, and one of them was warm', 'Four sites, one crew, one ladder. The painter has it'),
      { name: 'Watt, the electrician', shape: 'candle', skin: '#e8c04a', wear: '#3c5a8a', lines: ['The day that I leave, the lights go off. That is not a threat, that is the plan', 'The fuse box is on the right. Do not touch it. Well, touch it once', 'I put the switch at the door. Then the door left'] },
      { name: 'Pillow, for the bags', shape: 'blob', skin: '#d8a0b8', wear: WINE, lines: ['One of you will look for the others. The others will be under the beds. We are getting wider beds', 'The night porter starts when it is dark. The uniform has been let out twice', 'Your room is ready. Finding it is the game'] },
    ],
    scaffolds: [[-26, -64, 0.12, 2, 2], [61, -128, -Math.PI / 2, 3, 3]],
    heaps: [[boards, 22, -50, 0.3, 4], [sacks, -58, -44, 0.5, 4.4], [buckets('#3f7f73', '#b8485a', '#e0a93e'), 36, -66, 0.4, 2.4]],
    spots: [[-40, -52, 2.7], [40, -110, -0.6], [-14, -128, 1]],
  })
  const { still, shine, signs } = b
  const DEEP = FRONT - BACK
  const Z = (FRONT + BACK) / 2

  // ---------- the lobby ----------
  still.put(slab(0, Z, HALF * 2, DEEP, made('checker', '#efe2cc', { size: 4 }), 0.14))
  still.put(slab(0, FRONT + 1.4, HALF * 2, 2.8, paint('#b9a07e'), 0.2))
  still.put(slab(0, -84, 40, 24, paint(WINE), 0.22)); still.put(slab(0, -84, 37, 21, paint(BRASS), 0.28)); still.put(slab(0, -84, 35.6, 19.6, paint('#8f2f4a'), 0.34))
  still.put(slab(0, -140, 110, 52, made('concrete', '#6f6a86', { wear: 1 })))
  // the back wall with its three doors. Its other side is what the back of any wall in a play is
  still.put((q, f) => {
    let x = -HALF
    for (const d of [...DOORS, HALF + WIDE / 2]) { const to = d - WIDE / 2; papered(q, f, x, to); box(q, x, 0, -1, to - x, HIGH, 0.9, PLANK); x = d + WIDE / 2 }
    for (const d of DOORS) {
      papered(q, f, d - WIDE / 2, d + WIDE / 2, TALL + 0.6); box(q, d - WIDE / 2, TALL + 0.6, -1, WIDE, HIGH - TALL - 0.6, 0.9, PLANK)
      for (const k of [-1, 1]) box(q, d + k * (WIDE / 2 + 0.5) - 0.7, 0, -1.1, 1.4, TALL + 0.6, 1.9, paint(BRASS))
      box(q, d - WIDE / 2 - 1.2, TALL + 0.6, -1.1, WIDE + 2.4, 1.4, 2, paint(BRASS))
    }
    for (const x of [-42, -16, 16, 42]) { rod(q, [x, 22, -1], [x, 0, -8], 0.9, PLANK); box(q, x - 1, 0, -9.6, 2, 0.8, 2, BLACK) }
  }, 0, 0, BACK)
  for (const [x, l] of [[(-HALF - 33.5) / 2, 11.5], [-14, 17], [14, 17], [(HALF + 33.5) / 2, 11.5]]) s.wall(x, BACK - 0.4, l, 1.6, HIGH)
  for (const k of [-1, 1]) {
    still.put((q, f) => { papered(q, f, -DEEP / 2, DEEP / 2); box(q, -DEEP / 2, 0, -1, DEEP, HIGH, 0.9, PLANK); for (const x of [DEEP / 2 - 0.4, -DEEP / 2 - 1]) box(q, x, 0, -1.1, 1.4, HIGH + 0.4, 2.2, paint(CREAM)) }, k * HALF, 0, Z, (-k * Math.PI) / 2)
    s.wall(k * (HALF + 0.5), Z, 1.6, DEEP, HIGH)
  }
  // the desk, a bell on it, and all of the keys behind
  still.put((q, f) => {
    const [wood, top, brass] = [paint('#6d3f35'), paint('#f0e2c6'), paint(BRASS)]
    box(q, -11, 0, -1.8, 22, 4, 3.6, wood); box(q, -11.5, 4, -2.3, 23, 0.5, 4.6, top)
    for (let i = 0; i < 5; i++) frame(f, -10 + i * 4.2, 0.8, 1.84, 3.4, 2.6)
    q.add(new T.SphereGeometry(0.55, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(5, 4.6, 0.6), brass, 40); orb(q, 5, 5.2, 0.6, 0.13, brass, 6)
    box(q, -4, 4.5, -1, 3.4, 0.35, 2.4, paint('#f7f1e2')); f.line([-2.3, 4.88, -1], [-2.3, 4.88, 1.4])
    can(q, -8.6, 4.5, 0, 0.5, 0.3, brass, 10); rod(q, [-8.6, 4.7, 0], [-8.6, 6.2, 0], 0.16, brass)
    // the rack hangs on the wall that is behind it
    box(q, -9, 6.6, -8.4, 18, 10, 0.8, wood)
    for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const [x, y] = [-8.2 + i * 1.9, 7.2 + j * 2.3]; sheet(q, x, y, -7.54, 1.5, 1.9, paint('#3f221e')); if ((i * 5 + j * 3) % 7) { orb(q, x + 0.75, y + 1.3, -7.36, 0.2, brass, 6); sheet(q, x + 0.55, y + 0.3, -7.38, 0.4, 0.9, (i + j) % 3 ? paint('#d5402f') : CHALK) } }
  }, -HALF + 9, 0, -84, Math.PI / 2)
  s.wall(-HALF + 9, -84, 4.6, 23, 4.5)
  s.act(-HALF + 14, -84, 5, 'E: ring the bell', () => { a.sound.sing(1568, 0.7, 0.7); s.later(1.1, () => say(pick(['Something in the wall rolls over, and sleeps on', 'A bell answers, further in. Nobody has built anything there yet', 'Room 12 is ready. Room 12 was here a moment ago']))) })
  // somewhere to sit
  for (const [x, z, t, c] of [[-11, -84, Math.PI / 2, '#2f8f83'], [11, -84, -Math.PI / 2, '#2f8f83'], [0, -91, 0, '#e8a33d']] as const) { still.put(sofa(c), x, 0.34, z, t); s.put(new T.Group(), x, z, 0, 3.4); s.sits({ kind: 'sofa', x, y: s.high(x, z) + 0.34, z, w: 11.2, d: 4.4, h: 4.6, turn: (-t * 180) / Math.PI }, 2.5) }
  still.put((q) => { can(q, 0, 0.34, 0, 0.5, 1.7, paint(BRASS), 10); can(q, 0, 2, 0, 3, 0.3, paint('#f0e2c6'), 22); flat(q, -1.7, 2.36, 0.8, 1.6, 1.4, paint('#d5402f')); flat(q, 0.2, 2.36, 1.2, 1.7, 2.2, CHALK) }, 0, 0, -83)
  s.put(new T.Group(), 0, -83, 0, 2.6)
  for (const [x, z] of [[-41, -109], [41, -64], [-41, -62]]) { still.put(palm, x, 0.14, z, x); s.put(new T.Group(), x, z, 0, 1.4) }
  // a lift, which is a cupboard so far
  still.put((q) => {
    const [brass, leaf] = [paint(BRASS), paint('#c9b48a')]
    box(q, -5, 0, 0, 10, 12, 0.7, brass); for (const x of [-4.2, 0.05]) box(q, x, 0.2, 0.5, 4.15, 10.6, 0.3, leaf)
    q.add(new T.CircleGeometry(2, 20, 0, Math.PI).translate(0, 12.6, 0.72), paint(CREAM), 40); rod(q, [0, 12.7, 0.8], [-1.2, 14, 0.8], 0.2, BLACK)
    stripes(q, -5, 5, 0.86, 10, 1.1)
  }, HALF - 0.4, 0, -98, -Math.PI / 2)
  signs.push({ text: 'THE LIFT IS UPSTAIRS', high: 1.2, ink: '#2a2733', under: '#fff8ea', hand: true, at: [HALF - 1.4, 7.6, -98], turn: -Math.PI / 2, most: 9 })
  // the uniform between two of the doors
  still.put(uniform, 14, 0, BACK + 0.4)
  signs.push({ text: 'NIGHT PORTER', high: 0.8, ink: '#2a2733', under: '#ffd66b', at: [15.3, 9.6, BACK + 1.9], most: 2.4 })
  s.act(14, BACK + 5, 5, 'E: read the badge', () => say(pick(['NIGHT PORTER. HERE TO FIND YOU. The coat is nine feet long, and still a bit warm', 'In the pocket is a list of guests. All of them are called “under the bed”', 'Four sleeves. The tailor wrote: AS WISHED'])))
  // two wings to either side, for whoever wants a window
  const look = { wall: '#7a5f8c', trim: '#e9d3b4', base: '#5a4468', metal: '#8d86a8', accent: WINE }
  for (const k of [-1, 1]) house(s, still, { x: k * 71, z: -72, turn: -k * 0.3, w: 40, d: 34, base: 15, floors: k < 0 ? 4 : 2, step: 12, win: [4.4, 7], gap: 7.6, style: 'arch', look, seed: 31 + k, rich: true, sides: [k > 0, k < 0, false], crown: k < 0 ? 'flat' : 'none', roof: k < 0 ? [0] : [] })
  // the name over the back wall, on a frame of its own
  still.put((q) => { for (const x of [-24, -8, 8, 24]) { rod(q, [x, HIGH, 0], [x, HIGH + 11, 0], 0.5, BLACK); rod(q, [x, HIGH + 8, 0], [x, HIGH, -6], 0.4, BLACK) } for (const y of [2, 10.4]) rod(q, [-26, HIGH + y, 0], [26, HIGH + y, 0], 0.4, BLACK) }, 0, 0, BACK - 0.5)
  signs.push({ text: 'LATE CHECKOUT', high: 8.4, ink: '#ff9a72', under: '#2a1b3f', at: [0, HIGH + 6.2, BACK + 0.3], most: 50 }, { text: 'VACANCIES: ONE CORRIDOR', high: 2.4, ink: '#ffe08a', at: [-14, HIGH - 4.4, BACK + 1], most: 17 })

  // ---------- the corridor, on its rails ----------
  still.put((q) => { for (const z of [-4.6, -LONG + 1.4]) { for (let i = 0; i < 23; i++) box(q, -43.4 + i * 3.9, 0.12, z - 1.8, 1, 0.12, 3.6, paint('#4a3a44')); box(q, -44, 0.2, z - 0.3, 88, 0.3, 0.6, STEEL) } }, 0, 0, BACK)
  const car = new T.Group()
  car.position.z = BACK - 1.6
  s.root.add(car)
  new Pile().put(corridor).build(car)
  /** What of each lamp shines, and the light it gives, if there is one. */
  const lamps: { on: T.Object3D; light?: T.PointLight }[] = []
  // what hangs over the lobby hangs on a beam, as there is no ceiling yet
  still.put((q) => { for (const z of [-72, -98]) box(q, -HALF, HIGH - 0.4, z - 0.6, HALF * 2, 1.2, 1.2, BLACK) })
  const around = (n: number, r: number, f: (x: number, z: number) => void) => { for (let i = 0; i < n; i++) f(Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r) }
  for (const [x, z] of [[-24, -72], [24, -72], [0, -98]]) {
    still.put((q) => { const c = paint(BRASS); rod(q, [0, HIGH, 0], [0, 19.4, 0], 0.16, BLACK); can(q, 0, 17.4, 0, 0.5, 2, c, 10); q.add(new T.TorusGeometry(4, 0.22, 6, 26).rotateX(Math.PI / 2).translate(0, 17, 0), c, 60); around(4, 4, (u, v) => rod(q, [0, 18.6, 0], [u, 17, v], 0.16, c)) }, x, 0, z)
    const on = new Pile().put((q) => around(8, 4, (u, v) => orb(q, u, 17.9, v, 0.75, paint('#ffe6a8'), 8, 1.15)), x, 0, z).build(s.root, { lit: true })
    s.lamp(x, 15.4, z, '#ffc98a', 62, 2.2)
    lamps.push({ on, light: s.root.children.at(-1) as T.PointLight })
  }
  for (let i = 0; i < 3; i++) lamps.push({ on: new Pile().put((q) => { for (const k of [-1, 1]) orb(q, k * 4.5, 8.4, -10.6 - i * 12, 0.7, paint('#ffdf9a'), 8, 1.3); box(q, -1.6, TALL + 0.1, -8 - i * 15, 3.2, 0.25, 2, paint('#fff0c8'), false) }).build(car, { lit: true }) })
  // each door has a light over it, and something in front of it as long as there is nothing behind
  const bars = DOORS.map((x) => { const g = new T.Group(); g.position.set(x, 0.1, BACK + 2.4); s.root.add(g); new Pile().put(barrier(WIDE + 0.6)).build(g); s.wall(x, BACK + 0.6, WIDE, 3.4, 40); return { g, wall: s.walls.at(-1)! } })
  const open = DOORS.map((x) => ['#8fe08a', '#c0485a'].map((c) => new Pile().put((q) => box(q, x - 2.8, TALL + 3, BACK + 0.6, 5.6, 1.8, 0.5, paint(c))).build(s.root, { lit: true })))
  DOORS.forEach((x, i) => signs.push({ text: ['ROOMS 1 TO 8', 'ROOMS 9 TO 16', 'ALSO ROOMS'][i], high: 1.2, ink: '#2a1a22', at: [x, TALL + 3.9, BACK + 1.15], most: 5.2 }))
  const sides = [-1, 1].map((k) => { s.wall(k * (WIDE / 2), BACK - LONG / 2 - 1.6, 1, LONG, 14); return { k, wall: s.walls.at(-1)! } })
  s.wall(0, BACK - LONG - 1.6, WIDE, 1, 14)
  const end = s.walls.at(-1)!
  // one stands on its floor
  s.decks.push((x, z) => (Math.abs(x - car.position.x) < WIDE / 2 && z < BACK - 1.4 && z > BACK - 1.6 - LONG ? [0.9] : []))
  let [from, to, way, clack] = [1, 1, 1, 0]
  const settle = () => {
    const x = car.position.x
    for (const { k, wall } of sides) wall.x = x + k * (WIDE / 2)
    end.x = x
    bars.forEach((o, i) => { const free = way >= 1 && i === to; o.g.visible = !free; o.wall.high = free ? -10 : 40; open[i][0].visible = free; open[i][1].visible = !free })
  }
  settle()
  let on = lamps.length
  // with the last lamp goes the light of the whole place: a dark glass around the eyes, that leaves the ink alone
  const dark = new T.Mesh(new T.SphereGeometry(2, 12, 8), still_(new T.MeshBasicMaterial({ color: '#0a0822', side: T.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })))
  dark.renderOrder = 900
  dark.frustumCulled = false
  dark.raycast = () => {}
  s.root.add(dark)
  s.turns.push((dt) => {
    const to = 0.78 * (1 - on / lamps.length)
    const m = dark.material
    m.opacity += Math.max(-dt * 1.6, Math.min(dt * 1.6, to - m.opacity))
    dark.visible = m.opacity > 0.004
    const { x, y = 5.4, z } = a.eyes()
    dark.position.set(x, y, z)
  })
  const light = (n: number) => { on = n; lamps.forEach((l, i) => { l.on.visible = i < n; if (l.light) l.light.intensity = i < n ? Math.PI * 2.2 : 0 }) }
  s.turns.push((dt) => {
    if (way >= 1) return
    way = Math.min(1, way + dt / (TRIP * Math.abs(to - from)))
    car.position.x = DOORS[from] + (DOORS[to] - DOORS[from]) * way * way * (3 - 2 * way)
    if ((clack += dt) > 0.42) { clack = 0; a.sound.tock(0.35) }
    settle()
  })
  // the fuse box
  still.put((q, f) => {
    const grey = paint('#c9cdd8')
    box(q, -3, 3, 0, 6, 7, 1, grey); sheet(q, -2.5, 3.5, 1.04, 5, 6, paint('#6d7288'))
    for (let i = 0; i < 6; i++) { const [x, y] = [-2 + (i % 3) * 1.5, 6.6 - Math.floor(i / 3) * 2.2]; box(q, x, y, 1.04, 1, 1.6, 0.4, i === 4 ? paint('#d5402f') : CHALK); f.line([x, y + 0.8, 1.46], [x + 1, y + 0.8, 1.46]) }
    box(q, 3, 3, 0.8, 0.2, 7, 5, grey); rod(q, [0, 10, 0.5], [0, HIGH, 0.5], 0.4, STEEL)
  }, HALF - 0.5, 0, -78, -Math.PI / 2)
  signs.push({ text: 'DO NOT', high: 1.3, ink: '#fff8ea', under: '#d5402f', at: [HALF - 1.2, 11.4, -78], turn: -Math.PI / 2, most: 6 })
  const busy = () => on < lamps.length || way < 1
  s.act(HALF - 5, -78, 5.5, () => (busy() ? 'It is dark. Something rolls' : 'E: touch it once'), () => {
    if (busy()) return
    const all = lamps.length
    a.sound.clang(0.5)
    light(all - 1)
    for (let i = 2; i <= all; i++) s.later((i - 1) * 0.42, () => { light(all - i); a.sound.tock(0.7) })
    const back = () => {
      if (way < 1) return s.later(0.3, back)
      for (let i = 1; i <= all; i++) s.later(i * 0.16, () => { light(i); a.sound.tock(0.4) })
      s.later(all * 0.16 + 0.3, () => say('Watt, from far off: “Which one of you was that?” The corridor is at another door now'))
    }
    s.later(all * 0.42 + 0.7, () => { say('In the dark, something large sets off on small wheels'); from = to; to = (to + 1 + Math.floor(Math.random() * 2)) % 3; way = 0; s.later(1, back) })
  })
  DOORS.forEach((x, i) => s.act(x, BACK - LONG + 6, 4, () => (i === to ? 'E: look at the picture' : ''), () => { if (i === to) say('It is a picture of this corridor. In it, somebody looks at a picture') }, 0.9))
  shine.put((q) => { for (const k of [-1, 1]) tube(q, [[k * (HALF - 1.4), 22, FRONT - 3], [k * (HALF - 1.4), 22, BACK + 3]], '#ffcf8a', 0.24) })
  b.done()
}
