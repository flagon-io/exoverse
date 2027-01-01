/** Earth, on Foot, under construction: one street as at home, on an earth where nobody ever thought of the wheel. So the cars walk. */
import * as T from 'three'
import { worksAt } from '@/rules/universes/works'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { type Maker, pick } from '@/game/places/towns'
import { box, type Draw, frame, paint, poly, posed, say, sheet } from '@/scene/kit/kit'
import { barrier, BLACK, boards, CHALK, cloud, foreman, onWall, orb, PLANK, rod, round, sacks, SET, set, skeleton, slab, STEEL } from '@/game/places/site'
import { type Kind, LONGS, PARKED, stroll } from './stroll'

/** A shape seen from its side, as [along, up], made so wide. */
function side(q: Solid, p: [number, number][], w: number, c: T.Color, x = 0) {
  const parts = T.ShapeUtils.triangulateShape(p.map(([z, y]) => new T.Vector2(z, y)), [])
  for (const k of [-1, 1]) { const f = p.map(([z, y]): Corner => [x + (k * w) / 2, y, z]); for (const [i, j, l] of parts) q.triangles([f[i], f[j], f[l]], c); q.line(...f, f[0]) }
  p.forEach(([z, y], i) => { const [z1, y1] = p[(i + 1) % p.length]; poly(q, [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y1, z1], [x - w / 2, y1, z1]], c, false); q.line([x - w / 2, y, z], [x + w / 2, y, z]) })
}
/** How long a leg is, up to where it begins under a car. */
const LEG = 3
/** A leg with a knee and a shoe on it. fore: how far to the front the shoe is, up: how far off the ground. */
function leg(q: Solid, x: number, y: number, z: number, fore: number, up: number, trousers: T.Color, shoe: T.Color, big = 1) {
  const foot: Corner = [x, up + 0.7 * big, z + fore]
  const knee: Corner = [x, (y + foot[1]) / 2, z + fore * 0.5 + 0.6 * big]
  rod(q, [x, y + 0.3, z], knee, 0.95 * big, trousers); rod(q, knee, foot, 0.8 * big, trousers)
  orb(q, ...knee, 0.52 * big, trousers, 6)
  const f = z + fore
  side(q, [[f - 0.8 * big, up + 0.2], [f + 1.5 * big, up + 0.2], [f + 1.4 * big, up + 0.7 * big], [f + 0.4 * big, up + 1.2 * big], [f - 0.8 * big, up + 1.2 * big]], 1.1 * big, shoe, x)
  box(q, x - 0.62 * big, up, f - 0.9 * big, 1.24 * big, 0.26 * big, 2.5 * big, CHALK)
}
type Gait = 'stand' | 'left' | 'right' | 'sit'
/** What each looks like from its side, over its legs, and its windows. The front is at the end of its length. */
const SHAPES: Record<Kind, { body: [number, number][]; panes: [number, number][][]; front: [number, number, number, number] }> = {
  car: { body: [[-7.6, 0], [7.6, 0], [7.6, 1.8], [3.4, 2.4], [1, 4.7], [-3.8, 4.7], [-6.2, 2.7], [-7.6, 2.4]], panes: [[[2.5, 2.5], [0.7, 4.3], [-1.1, 4.3], [-1.1, 2.5]], [[-1.6, 2.5], [-1.6, 4.3], [-3.6, 4.3], [-5, 2.8]]], front: [3.3, 1.2, 2.55, 4.5] },
  van: { body: [[-8.4, 0], [8.4, 0], [8.4, 2.4], [5.8, 3], [4, 5.8], [-8.4, 5.8]], panes: [[[4.9, 3.1], [3.5, 5.3], [0.8, 5.3], [0.8, 3.1]], [[0.2, 3.1], [0.2, 5.3], [-3.2, 5.3], [-3.2, 3.1]]], front: [5.74, 4.13, 3.1, 5.6] },
  truck: { body: [[-9, 0], [9, 0], [9, 2.5], [5, 3], [3, 5.6], [-1, 5.6], [-1.4, 2.8], [-9, 2.8]], panes: [[[4.2, 3.1], [2.6, 5.1], [-0.6, 5.1], [-0.8, 3.1]]], front: [4.92, 3.15, 3.1, 5.4] },
}
/** A car as they have them. It looks to the front. */
const auto = (c: string, kind: Kind, gait: Gait, shoe = '#fff8ea'): Draw => (q) => {
  const [body, glass, grey, light, tail] = [c, '#2f4a5e', '#d6d9e2', '#fff0b8', '#d5402f'].map(paint)
  const y = gait === 'sit' ? 0.9 : LEG
  const long = LONGS[kind]
  const { body: shape, panes, front: [z0, z1, u0, u1] } = SHAPES[kind]
  side(q, shape.map(([z, u]) => [z, u + y]), 6.2, body)
  for (const k of [-1, 1]) for (const p of panes) poly(q, p.map(([z, u]): Corner => [k * 3.16, y + u, z]), glass)
  poly(q, [[-2.7, y + u0, z0 + 0.1], [2.7, y + u0, z0 + 0.1], [2.4, y + u1, z1 + 0.1], [-2.4, y + u1, z1 + 0.1]], glass)
  if (kind === 'car') poly(q, [[-2.6, y + 2.9, -6.1], [2.6, y + 2.9, -6.1], [2.4, y + 4.5, -4.1], [-2.4, y + 4.5, -4.1]], glass)
  // square lights, as one had no reason to think of others
  for (const x of [-2.2, 2.2]) { box(q, x - 0.65, y + 0.9, long, 1.3, 0.8, 0.12, light); box(q, x - 0.6, y + 1, -long - 0.12, 1.2, 0.8, 0.12, tail) }
  for (const z of [long - 0.3, -long - 0.5]) box(q, -3.3, y - 0.1, z, 6.6, 0.8, 0.8, grey)
  for (const k of [-1, 1]) box(q, k * 3.4 - 0.4, y + 2.6, z0 - 1.6, 0.8, 0.7, 0.5, body)
  if (kind === 'truck') { box(q, -2.5, y + 2.7, -long + 0.5, 5, 0.3, 6.8, BLACK); for (let i = 0; i < 3; i++) box(q, -2 + i * 1.5, y + 3, -long + 2, 1.1, 1.3, 3, PLANK) }
  const [cloth, shoes] = [paint('#3b4a78'), paint(shoe)]
  for (const x of [-2.4, 2.4]) for (const z of [long - 2.6, -long + 2.6]) {
    if (gait === 'sit') { leg(q, x * 1.25, y + 0.1, z, 2.6, 0, cloth, shoes); continue }
    // as a horse does it: one in front, and the one across from it as well
    const ahead = (x > 0 === z > 0) === (gait === 'left')
    leg(q, x, LEG, z, gait === 'stand' ? 0.1 : ahead ? 1.7 : -1.5, gait === 'stand' || ahead ? 0 : 0.5, cloth, shoes)
  }
}
const [CLOTH, RED] = ['#5a4a3a', '#d5402f']
const cart: Draw = (q) => {
  const [cloth, shoe] = [CLOTH, RED].map(paint)
  for (const y of [2.6, 3.4, 4.2]) { const o = (y - 2.6) * 0.2; const p: Corner[] = [[-1.1 - o, y, -1.6 - o], [1.1 + o, y, -1.6 - o], [1.1 + o, y, 1.6 + o], [-1.1 - o, y, 1.6 + o]]; p.forEach((c, i) => rod(q, c, p[(i + 1) % 4], 0.12, STEEL)) }
  for (const x of [-1, -0.34, 0.34, 1]) for (const z of [-1.6, 1.6]) rod(q, [x, 2.6, z], [x * 1.3, 4.2, z * 1.2], 0.1, STEEL)
  box(q, -1.1, 2.5, -1.6, 2.2, 0.12, 3.2, STEEL); rod(q, [-1.4, 4.7, -2.4], [1.4, 4.7, -2.4], 0.3, shoe); for (const x of [-1.4, 1.4]) rod(q, [x, 4.7, -2.4], [x, 4.2, -1.9], 0.14, STEEL)
  box(q, -0.8, 2.7, -0.6, 1, 1.4, 1, paint('#e8b04a')); box(q, 0.3, 2.7, 0.2, 0.7, 2, 0.6, paint('#5fae62'))
  for (const x of [-0.9, 0.9]) for (const z of [-1.2, 1.2]) leg(q, x, 2.4, z, 0.1, 0, cloth, shoe, 0.55)
}
const bin: Draw = (q) => {
  box(q, -1.3, 1.8, -1.3, 2.6, 3.6, 2.6, paint('#4f8a5e')); box(q, -1.5, 5.4, -1.5, 3, 0.4, 3.1, paint('#3f7350'))
  for (const x of [-0.8, 0.8]) leg(q, x, 1.7, 0, 0.1, 0, paint(CLOTH), CHALK, 0.55)
}
const barrow: Draw = (q) => {
  side(q, [[-1.8, 3.4], [-1.2, 1.9], [0.8, 1.9], [2.2, 3.4]], 2.4, paint('#4f8fb0'))
  for (const x of [-1, 1]) { rod(q, [x, 2.4, -1], [x, 3, -4.4], 0.22, PLANK); rod(q, [x * 0.8, 2, -1.2], [x * 0.8, 0, -1.6], 0.2, PLANK) }
  leg(q, 0, 1.9, 1, 0.2, 0, paint(CLOTH), paint(RED), 0.6)
}
/** It has six shoes where one would expect something else. They were close. */
const bicycle: Draw = (q) => {
  const c = paint(RED)
  for (const [u, v] of [[[1.9, -2.2], [3.8, -0.9]], [[3.8, -0.9], [3.9, 1.3]], [[1.9, -2.2], [1.8, -0.4]], [[1.8, -0.4], [3.8, -0.9]], [[1.8, -0.4], [3.6, 1.4]], [[4.6, 1.2], [1.9, 2.1]]]) rod(q, [0, u[0], u[1]], [0, v[0], v[1]], 0.22, c)
  rod(q, [-0.9, 4.7, 0.9], [0.9, 4.7, 0.9], 0.2, BLACK); box(q, -0.35, 4, -1.4, 0.7, 0.25, 1.2, BLACK)
  for (const z of [-2.2, 2.1]) for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2 + (z > 0 ? 0.5 : 0); const [u, v] = [Math.sin(t) * 1.4, -Math.cos(t) * 1.4]; rod(q, [0, 1.9, z], [0, 1.9 + v, z + u], 0.2, STEEL); box(q, -0.32, 1.7 + v, z + u - 0.4, 0.64, 0.5, 1.2, i ? CHALK : paint('#3b4a78')) }
}
/** A house for one family, with a porch, and a garage for something that sleeps standing. Its front is at z 0. */
const home = (wall: string, roof: string, door: string, flip: 1 | -1): Draw => (q, f) => {
  const [siding, trim, tiles, glass, leaf] = [made('clapboard', wall, { wear: 0 }), paint('#fffaf0'), paint(roof), paint('#3a5a70'), paint(door)]
  /** The left edge of something that begins at x and is so wide, on whichever side it is. */
  const X = (x: number, w = 0) => (flip > 0 ? x : -x - w)
  // its ridge goes to the back, and looks at the street as a triangle
  const gable = (x: number, w: number, z: number, d: number, h: number, up: number) => {
    const [l, m] = [X(x, w), X(x, w) + w / 2]
    box(q, l, 0, z - d, w, h, d, siding)
    for (const e of [z, z - d]) poly(q, [[l, h, e], [l + w, h, e], [m, h + up, e]], siding)
    const [front, back, low] = [z + 1.2, z - d - 1.2, h - (up * 2.8) / w]
    for (const k of [-1, 1]) {
      const o = m + k * (w / 2 + 1.4)
      for (const t of [0, 0.5]) poly(q, [[o, low + t, front], [m, h + up + t, front], [m, h + up + t, back], [o, low + t, back]], tiles, t > 0)
      for (const e of [front, back]) poly(q, [[o, low, e], [m, h + up, e], [m, h + up + 0.5, e], [o, low + 0.5, e]], trim)
      for (let i = 1; i < 7; i++) { const t = i / 7; const [u, v] = [o + (m - o) * t, low + (h + up - low) * t + 0.53]; f.line([u, v, front], [u, v, back]) }
    }
  }
  const pane = (x: number, y: number, z: number, w: number, h: number) => { const l = X(x, w); box(q, l - 0.4, y - 0.4, z, w + 0.8, h + 0.8, 0.3, trim); sheet(q, l, y, z + 0.35, w, h, glass); frame(q, l, y, z + 0.37, w, h); q.line([l + w / 2, y, z + 0.38], [l + w / 2, y + h, z + 0.38]); q.line([l, y + h / 2, z + 0.38], [l + w, y + h / 2, z + 0.38]) }
  gable(-20, 26, 0, 28, 19, 9)
  gable(6, 16, -4, 22, 10.6, 6)
  for (const x of [-17.6, -9.3, -1]) pane(x, 12.4, 0, 4.6, 5)
  pane(-17.6, 2.8, 0, 7.4, 5.4)
  const d = X(-4.6, 5)
  box(q, d - 0.5, 0.8, 0, 6, 9, 0.35, trim); box(q, d + 0.4, 0.8, 0.1, 4.2, 7.8, 0.45, leaf); orb(q, d + (flip > 0 ? 4 : 1), 4.4, 0.7, 0.18, paint('#ffd66b'), 6)
  // the porch
  box(q, X(-20, 26), 0, 0, 26, 0.8, 7, trim); for (const x of [-19.4, -8, 4.8]) box(q, X(x, 0.8), 0.8, 5.8, 0.8, 9, 0.8, trim)
  box(q, X(-20.6, 27.2), 9.8, 0, 27.2, 0.6, 7.8, tiles); box(q, X(-4.6, 5), 0, 7, 5, 0.4, 1.6, trim)
  // the garage door is as high as whatever has to walk out of it
  const g = X(8.6, 10.8)
  box(q, g - 0.6, 0, -4, 12, 9.4, 0.3, trim); sheet(q, g, 0, -3.64, 10.8, 8.8, paint('#e9e2d2')); for (let j = 1; j < 5; j++) q.line([g, j * 1.76, -3.6], [g + 10.8, j * 1.76, -3.6])
  // and next to it, on a mat, what it wore yesterday
  box(q, X(22.4, 5), 0, -3.4, 5, 0.12, 6, paint('#8a6a4a')); for (let i = 0; i < 4; i++) box(q, X(23 + (i % 2) * 2.1, 1.2), 0.12, -2.8 + Math.floor(i / 2) * 2.7, 1.2, 0.9, 2.1, i % 3 ? CHALK : paint('#e8674a'))
  for (let i = 0; i < 5; i++) q.add(new T.IcosahedronGeometry(1.5 + (i % 2) * 0.5, 1).scale(1.2, 0.8, 1).translate(X(-18.6 + i * 2.6), 1, 8.6), paint(i % 2 ? '#5fa04f' : '#74b95a'), 30)
}
const tree = (h: number): Draw => (q) => {
  const bark = paint('#8a5f45')
  rod(q, [0, 0, 0], [0, h * 0.5, 0], 1.6, bark); rod(q, [0, h * 0.4, 0], [2.4, h * 0.62, 0.6], 0.8, bark)
  for (const [x, y, z, r, c] of [[0, 0.72, 0, 0.27, '#5fa04f'], [0.2, 0.62, 0.12, 0.2, '#74b95a'], [-0.2, 0.62, -0.06, 0.2, '#4f8f48'], [0.02, 0.9, 0.03, 0.17, '#74b95a']] as const) q.add(new T.IcosahedronGeometry(h * r, 1).scale(1, 0.86, 1).translate(x * h, y * h, z * h), paint(c), 30)
}
/** Where cars get their shoes. */
const shoeShop: Draw = (q, f) => {
  const [brick, trim, glass, blue, red] = [made('brick', '#c9755a', { wear: 0 }), ...['#fff3dc', '#ffe9b0', '#2f6b8a', RED].map(paint)]
  box(q, -30, 0, -22, 60, 20, 22, brick, true, trim); box(q, -30.8, 19, -22.8, 61.6, 1.6, 24.4, trim); box(q, -30, 11.6, 0, 60, 5, 1.6, blue)
  for (const x of [-28, 8]) {
    box(q, x - 0.5, 1.6, 0, 21, 9.4, 0.4, trim); sheet(q, x, 2, 0.46, 20, 8.6, glass); f.line([x + 10, 2, 0.5], [x + 10, 10.6, 0.5])
    for (let j = 0; j < 2; j++) { box(q, x, 2.4 + j * 4, 0.47, 20, 0.24, 1.6, PLANK); for (let i = 0; i < 6; i++) { const [u, y] = [x + 0.8 + i * 3.2, 2.7 + j * 4]; poly(q, [[u, y, 1.4], [u + 2.4, y, 1.4], [u + 2.2, y + 0.7, 1.4], [u + 1.1, y + 1.5, 1.4], [u, y + 1.6, 1.4]], paint([RED, '#fff8ea', '#3d8f8a', '#e8b04a', '#3b4a78'][(i + j * 2) % 5])); box(q, u - 0.05, y - 0.04, 0.9, 2.5, 0.24, 0.9, CHALK) } }
  }
  box(q, -5, 0, 0, 10, 10.8, 0.5, trim); for (const x of [-4.4, 0.1]) { box(q, x, 0.2, 0.3, 4.3, 10, 0.4, blue); sheet(q, x + 0.6, 3.4, 0.74, 3.1, 6, glass) }
  // one of theirs, as large as they come, seen from its side
  for (const z of [-3, -9]) poly(q, [[-11, 21.4, z], [12, 21.4, z], [11.4, 24.6, z], [3, 27.4, z], [-1.4, 32, z], [-11, 32, z]], red)
  const p: [number, number][] = [[12, 21.4], [11.4, 24.6], [3, 27.4], [-1.4, 32], [-11, 32], [-11, 21.4]]
  p.slice(1).forEach(([x, y], i) => poly(q, [[p[i][0], p[i][1], -3], [x, y, -3], [x, y, -9], [p[i][0], p[i][1], -9]], red))
  box(q, -11.6, 20.6, -9.6, 24.4, 1.4, 7.2, CHALK); for (let i = 0; i < 4; i++) rod(q, [-0.6 + i * 1.2, 31 - i * 1.25, -2.8], [-0.6 + i * 1.2, 31 - i * 1.25, -9.2], 0.5, CHALK)
}

export const onfoot: Maker = (s, a) => {
  const w = worksAt('onfoot')!
  const b = set(s, a, w, {
    sky: {
      bands: [['#e6f5f6', 0.14], ['#bfe6f2', 0.4], ['#93d2ee', 0.74], ['#6cbde8', 1]],
      until: (t) => 80 + 11 * Math.sin(t * 2 + 2.2) + 9 * Math.sin(t * 5 + 0.5),
      more: (q) => {
        const [far, near] = ['#a9cfa6', '#83b981'].map(paint)
        const k = (Math.PI * 2) / 80
        const hills = (high: (t: number) => number, c: T.Color, off: number) => { for (let i = 0; i < 80; i++) poly(q, [onWall(i * k, 0, off), onWall((i + 1) * k, 0, off), onWall((i + 1) * k, high((i + 1) * k), off), onWall(i * k, high(i * k), off)], c, false) }
        hills((t) => 15 + 6 * Math.sin(t * 3), far, 0.5); hills((t) => 8 + 4 * Math.sin(t * 5 + 1), near, 0.9)
        round(q, -0.5, 70, 10, paint('#ffdf6b'), { high: 76 })
        for (const [t, y, r] of [[0.24, 58, 12], [-1.05, 54, 11], [1.35, 58, 13], [2.5, 52, 12], [-2.2, 58, 10]]) cloud(q, t, y, r, CHALK)
        // an airliner, on its way over the clouds in long steps
        const at = (off: number) => ([u, v]: number[]): Corner => onWall(0.24 + u / SET.r, 72 + v, off)
        const [hull, red, glass, cloth] = ['#f4f6fa', '#e8674a', '#3a5a70', '#3b4a78'].map(paint)
        for (const [x, f] of [[-8, -3], [7, 3.6]]) { poly(q, [[x + f, -5], [x + f + 1, -5], [x + 1, 0.4], [x, 0.4]].map(at(2.2)), cloth); poly(q, [[x + f - 0.3, -6.2], [x + f + 2.6, -6.2], [x + f + 1.4, -4.8], [x + f - 0.3, -4.8]].map(at(2.4)), red) }
        poly(q, [[-13, 0], [10, 0], [14, 1.6], [12, 4], [-13, 4.2]].map(at(2.6)), hull); poly(q, [[-13, 4], [-9.6, 4], [-13.6, 9], [-15.4, 9]].map(at(2.5)), red); poly(q, [[-7, -1.6], [-4, -1.6], [3, 1.6], [-3, 1.6]].map(at(2.9)), red)
        for (let i = 0; i < 8; i++) { const u = -9 + i * 2.2; poly(q, [[u, 2.4], [u + 1, 2.4], [u + 1, 3.4], [u, 3.4]].map(at(2.9)), glass, false) }
      },
    },
    sign: [-42, -8, 0.8], lunch: [40, -12], painter: 0.62,
    cones: [[-14, -26], [14, -28], [-16, 2], [-15, -146], [15, -150], [26, 2]],
    crew: [
      foreman('Everything here had to be carried. By us', 'Somebody drew a wheel on a napkin once. We all agreed that it would fall over', 'Four sites, one crew. We walk between them, obviously'),
      { name: 'Clog', shape: 'stilt', skin: '#a8c46a', wear: '#e8674a', lines: ['Whistle for a car. If it knows you, it comes. If it does not, it comes too, but slower', 'You park it once. After that it parks where it likes', 'Mine needs new shoes every spring. Four of them. It wants the ones that light up'] },
      { name: 'Merrily', shape: 'bird', skin: '#6fa8c9', wear: '#e8b04a', lines: ['It will be your own street, with your own house. Only the driveway is a good deal quieter', 'Rush hour is lovely. You can hear all of them hum', 'A roundabout? We have one. They hold hands'] },
    ],
    heaps: [[boards, 27, -86, 0.3, 4], [sacks, 27, -134, 0.5, 4.4]],
    spots: [[-21, -150, 0.9], [22, -130, -2.2]],
  })
  const { still, signs, live } = b

  // ---------- the street ----------
  const [grass, walk, road] = [paint('#8cc56a'), made('concrete', '#ded8cc', { size: 5 }), paint('#6f7382')]
  for (const k of [-1, 1]) { still.put(slab(k * 48, -86, 62, 132, grass, 0.1)); still.put(slab(k * 14.6, -92, 5, 150, walk, 0.42)) }
  still.put(slab(0, -92, 24, 150, road, 0.14)); still.put(slab(0, -181, 40, 28, road, 0.13))
  // where one would have a line, they have steps: this is the way, and at this pace
  still.put((q) => { const c = paint('#fff3c4'); for (let i = 0; i < 24; i++) { const [x, z] = [i % 2 ? 0.8 : -0.8, -22 - i * 6]; poly(q, [[x - 0.5, 0.2, z], [x + 0.5, 0.2, z], [x + 0.6, 0.2, z - 1.5], [x, 0.2, z - 2.3], [x - 0.6, 0.2, z - 1.5]], c, false); poly(q, [[x - 0.45, 0.2, z + 1.2], [x + 0.45, 0.2, z + 1.2], [x + 0.45, 0.2, z + 0.3], [x - 0.45, 0.2, z + 0.3]], c, false) } })
  const place = (k: 1 | -1, z: number, wall: string, roof: string, door: string, flip: 1 | -1) => {
    still.put(home(wall, roof, door, flip), k * 36, 0.1, z, (-k * Math.PI) / 2)
    const along = (u: number) => z + k * u * flip
    still.put(slab(k * 22.2, along(-2.1), 10.4, 4, made('cobbles', '#d9cfbd', { wear: 0, size: 1.6 }), 0.2)); still.put(slab(k * 28.4, along(14), 22.6, 12.4, walk, 0.18))
    s.wall(k * 50, along(-7), 28, 26, 19); s.wall(k * 51, along(14), 22, 16, 11); s.wall(k * 27.4, along(-13.4), 4, 13, 2)
  }
  place(-1, -52, '#f2d58a', '#b0604a', '#3d8f8a', 1); place(1, -56, '#a9cfe0', '#56688a', RED, 1); place(-1, -106, '#eab0a0', '#7a5a68', '#e8b04a', -1)
  // the last one is still being put up
  still.put(skeleton(36, 28, 2, 10), 36, 0.1, -108, -Math.PI / 2); s.wall(50, -108, 28, 36, 20)
  for (const z of [-100, -112]) still.put(barrier(9), 27, 0.1, z, -Math.PI / 2)
  for (const [x, z, h] of [[-23, -79, 24], [23, -78, 26], [-66, -24, 25], [-60, -79, 30], [62, -82, 28], [-25, -134, 23], [68, -34, 26], [-66, -134, 32]]) { still.put(tree(h), x, 0.1, z, x); s.put(new T.Group(), x, z, 0, 1.4) }
  // what stands on any sidewalk
  const stand = (draw: Draw, x: number, z: number, t = 0, r = 0.8) => { still.put(draw, x, 0.42, z, t); s.put(new T.Group(), x, z, 0, r) }
  const post: Draw = (q) => rod(q, [0, 0, 0], [0, 7.6, 0], 0.34, STEEL)
  for (const [x, z, text, under, ink] of [[14.6, -34, 'NO TROTTING', '#fff8ea', RED], [-14.6, -84, '3 MILES, THEN REST', '#fff8ea', '#2a2733'], [14.6, -134, 'LEFT, RIGHT, LEFT', '#ffc93a', '#2a2733'], [14.6, -21, 'WHISTLE FOR A CAR', '#2f6b8a', '#fff8ea']] as const) { stand(post, x, z, 0, 0.5); signs.push({ text, high: 1.7, ink, under, at: [x, 8, z + 0.3], turn: x < 0 ? 0.35 : -0.35, both: true, most: 9 }) }
  // the clock, of course, has corners
  stand((q) => { rod(q, [0, 0, 0], [0, 12, 0], 0.7, BLACK); box(q, -2.2, 12, -0.7, 4.4, 4.4, 1.4, BLACK); for (const k of [1, -1]) { const z = k * 0.76; poly(q, [[-1.8, 12.4, z], [1.8, 12.4, z], [1.8, 16, z], [-1.8, 16, z]], CHALK); q.line([0, 14.2, z * 1.08], [0, 15.6, z * 1.08]); q.line([0, 14.2, z * 1.08], [k, 14.2, z * 1.08]) } }, -14.6, -40, 0.3)
  for (const [x, z] of [[14.8, -68], [-14.8, -120], [14.8, -160]]) stand((q) => { const k = -Math.sign(x); rod(q, [0, 0, 0], [0, 17, 0], 0.5, BLACK); rod(q, [0, 17, 0], [k * 5, 18, 0], 0.4, BLACK); box(q, k * 5 - 1.1, 17.2, -0.7, 2.2, 0.8, 1.4, paint('#fff0b8')) }, x, z, 0, 0.6)
  // at the end of the street: shoes, for all sizes of things
  still.put(shoeShop, 0, 0.1, -199); s.wall(0, -210, 60, 22, 20)
  signs.push({ text: 'SOLES & LACES, WHILE YOU STAND', high: 3.4, ink: '#fff3dc', at: [0, 14.2, -197.3], most: 56 })
  s.act(0, -194, 5, 'E: try the door', () => { a.sound.tock(0.5); say(pick(['CLOSED: OUT FOR A WALK', 'Fours only. You have two feet, and they noticed', 'In the window: snow boots, forty of them, for one bus'])) })
  stand(bin, 15.6, -76, -1.4, 1.6); stand(bin, -15.4, -31, 1.5, 1.6); stand(cart, -14.6, -114, 0.7, 1.8); stand(barrow, 24, -92, 2.4, 1.8); stand(bicycle, 15, -46, 0.5, 1.6)
  s.act(15, -46, 4, 'E: look at the bicycle', () => say('Six shoes, all left ones. It has never gone anywhere, but they are proud of it'))
  s.act(24, -92, 4, 'E: look at the barrow', () => say('One leg in front, and two handles. It has a limp, or that is how they walk'))

  // ---------- cars ----------
  // some just stand there, with their legs under them or not
  for (const { paint: c, kind, gait, x, z, yaw, wide, long } of PARKED) { still.put(auto(c, kind, gait), x, 0.18, z, yaw); s.wall(x, z, long * 2, wide * 2, 8) }
  // others are out for a walk by themselves, and the next one stops for whoever whistles: see stroll.ts
  const LOOKS = [['#e8674a', 'car', '#fff8ea'], ['#5fae9a', 'van', '#fff8ea'], ['#4f8fd0', 'car', '#ffd66b'], ['#f2d36a', 'car', '#fff8ea']] as const
  const walk_ = stroll(LOOKS.map(([, kind]) => kind))
  const bodies = LOOKS.map(([c, kind, shoe]) => ({ sat: live.add(posed(auto(c, kind, 'sit', shoe), auto(c, kind, 'stand', shoe))), up: live.add(posed(auto(c, kind, 'left', shoe), auto(c, kind, 'right', shoe))) }))
  s.pushes.push(walk_.push)
  s.turns.push((dt) => {
    if (walk_.tick(dt, s.me.x, s.me.z)) { a.sound.beep(false); say(pick(['It came all this way, and now it wants to know what for', 'It looks at you with both lights. Good car', 'It is wearing its good shoes'])) }
    walk_.cars.forEach((c, i) => {
      const { x, z, yaw } = walk_.shape(c)
      const [k, g, down] = [Math.sin(c.step), c.going, c.rise < 1]
      live.set(bodies[i].sat, x, 0.16, z, yaw, down ? 1 : 0, c.rise * c.rise * (3 - 2 * c.rise))
      live.set(bodies[i].up, x, 0.16 + Math.abs(k) * 0.24 * g, z, yaw, down ? 0 : 1, 0.5 + 0.5 * k * g, 0, k * 0.025 * g)
    })
  })
  const call = () => {
    a.sound.whistle()
    say(walk_.call(s.me.x, s.me.z) ? 'Somewhere down the street, something pricks up its mirrors' : 'It heard you the first time')
  }
  for (const [x, z] of [[14.6, -18], [-14.6, -88], [14.6, -146]]) s.act(x, z, 6, 'E: whistle', call)
  b.done()
}
