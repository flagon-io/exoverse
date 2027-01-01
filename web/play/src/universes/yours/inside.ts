/** Your Idea Here: a level lot, with water, power, and somebody who has tidied up. What stands here next is up to whoever asks. */
import * as T from 'three'
import { worksAt } from '@/rules/universes/works'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { type Maker, pick } from '@/game/places/towns'
import { box, type Draw, paint, Pile, poly, say } from '@/scene/kit/kit'
import { BLACK, boards, buckets, can, CHALK, cloud, foreman, orb, PLANK, PLY, rod, sacks, SET, set, slab, STEEL, stripes, YELLOW } from '@/game/places/site'

/** The lot, from its middle, and where ideas come up out of the ground. */
const LOT = { z: -78, w: 92, d: 78 }
const SLOT = { z: -96, w: 34 }
type Flat = [number, number][]
type Put = (p: Flat, c: string, off?: number) => void
/** Cardboard, as one would cut it: seen from the front, with a brown edge, and struts behind it. What has no `off` is cut out, and the rest is glued on. */
const cut = (draw: (put: Put) => void): Draw => (q) => {
  draw((p, c, off = 0) => {
    const f = p.map(([x, y]): Corner => [x, y, off])
    // whatever has a dent in it comes in pieces that have none
    const parts = T.ShapeUtils.triangulateShape(p.map(([x, y]) => new T.Vector2(x, y)), [])
    const face = (all: Corner[], paper: T.Color) => { for (const [i, j, k] of parts) q.triangles([all[i], all[j], all[k]], paper); q.line(...all, all[0]) }
    face(f, paint(c))
    if (off) return
    const b = p.map(([x, y]): Corner => [x, y, -0.5])
    face(b, PLY)
    f.forEach((u, i) => { const n = (i + 1) % f.length; q.triangles([u, f[n], b[n], u, b[n], b[i]], paint('#b08a5a')) })
  })
  for (const x of [-4, 4]) rod(q, [x, 0, -0.9], [x, 9, -0.9], 0.5, PLANK)
}
/** Part of a circle, from so much to so much of a whole turn. */
const curve = (x: number, y: number, r: number, from = 0, to = 1, n = 14, flat = 1): Flat => Array.from({ length: to - from === 1 ? n : n + 1 }, (_, i) => { const t = (from + ((to - from) * i) / n) * Math.PI * 2; return [x + Math.cos(t) * r, y + Math.sin(t) * r * flat] })
const flatBox = (x: number, y: number, w: number, h: number): Flat => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
/** What others have thought of so far. None of it is planned, and all of it is allowed. */
const IDEAS: [line: string, draw: Draw][] = [
  ['A whale with a town on it. It would have to be told before every dive', cut((p) => {
    p([[-15, 6], [-13, 2], [-4, 0], [6, 0], [12, 3], [15, 9], [18, 13], [13.6, 12.4], [11, 14], [10.6, 9], [5, 11], [-8, 12], [-14, 10]], '#4f8fb0'); p([[-14.4, 5], [-12.8, 2.2], [-4, 0.3], [4, 0.4], [-2, 3], [-10, 4.6]], '#e9f3f4', 0.08); p(curve(-9.6, 7.6, 0.7), '#2a2733', 0.12)
    for (const [x, h, c] of [[-8, 4, '#e8674a'], [-3, 6, '#f2d36a'], [2, 4.6, '#5fae9a']] as const) { p([[x, 10.6], [x + 4, 10.6], [x + 4, 11 + h], [x + 2, 13.4 + h], [x, 11 + h]], c, 0.14); p(flatBox(x + 1.2, 11.8, 1.4, 2), '#2f4a5e', 0.22) }
  })],
  ['Everything in one cup of tea. You would be small, and the spoon would be a problem', cut((p) => {
    p([...curve(13.4, 9, 5, -0.25, 0.22), ...curve(13.4, 9, 3, -0.25, 0.22).reverse()], '#efe6d2')
    p([...curve(0, 13, 12, 0.5, 1, 16, 0.98), [12, 14], [-12, 14]], '#fff8ea', 0.08); p([[-16, 0], [16, 0], [19, 2.4], [-19, 2.4]], '#e8674a', 0.16); p([[-11, 14], [11, 14], [6, 15.4], [0, 14.4], [-6, 15.4]], '#a8604a', 0.16)
    p([[-6, 16.6], [-4, 14.6], [4, 14.6], [6, 16.6]], '#8a5f45', 0.24); p(flatBox(-0.2, 16.6, 0.5, 10), '#8a5f45', 0.24); p([[0.8, 17.6], [7, 17.6], [0.8, 25]], '#f2d36a', 0.24)
    for (const x of [-7, 0, 7]) p(curve(x, 8, 1.5), '#5fae9a', 0.16)
  })],
  ['A school for ghosts. First lesson: doors. Second lesson: what for', cut((p) => {
    p([[-14, 0], [14, 0], [14, 13], [6, 13], [0, 19], [-6, 13], [-14, 13]], '#8f7be0'); p([[-2, 17], [2, 17], [2, 23], [0, 26], [-2, 23]], '#6d5ac0', 0.08); p(curve(0, 14, 1.8), '#fff8ea', 0.16)
    for (const x of [-11.6, -6.4, 3.2, 8.4]) p(flatBox(x, 6, 3.2, 4.6), '#ffd98a', 0.1)
    p([[-2, 0], [2, 0], [2, 5], [0, 7], [-2, 5]], '#4a3a80', 0.1)
    for (const [x, c] of [[-10, '#fff8ea'], [9, '#e6f5f6']] as const) { p([[x - 2, 0.6], [x - 1, 1.6], [x, 0.6], [x + 1, 1.6], [x + 2, 0.6], ...curve(x, 4, 2, 0, 0.5, 8)], c, 0.4); for (const k of [-0.7, 0.7]) p(curve(x + k, 4.2, 0.3, 0, 1, 8), '#2a2733', 0.5) }
  })],
  ['Nothing but doors. Somebody lives behind one of them, and would like to be left alone', cut((p) => {
    for (const [x, h, c] of [[-15, 11, '#d5402f'], [-9, 14, '#3d8f8a'], [-3, 18, '#e8b04a'], [3, 13, '#4f8fd0'], [9, 16, '#ff7fa8']] as const) { p(flatBox(x, 0, 5.4, h), '#fff8ea'); p(flatBox(x + 0.6, 0.2, 4.2, h - 0.9), c, 0.1); p(curve(x + 4.1, h * 0.46, 0.35, 0, 1, 8), '#2a2733', 0.18) }
  })],
  ['A lighthouse for lost ships, of the kind that float over it', cut((p) => {
    const k = (y: number) => 4.6 - ((y - 3) / 18) * 1.6
    p([[-8, 0], [8, 0], [5, 3], [-5, 3]], '#7a7f8e'); p([[-4.6, 3], [4.6, 3], [3, 21], [-3, 21]], '#fff8ea'); for (const y of [5, 11, 17]) p([[-k(y), y], [k(y), y], [k(y + 3), y + 3], [-k(y + 3), y + 3]], '#d5402f', 0.1)
    p([[2.4, 23], [18, 19.6], [18, 26]], '#ffefb0', 0.05); p([[-2.4, 23], [-18, 26], [-18, 19.6]], '#ffefb0', 0.05)
    p(flatBox(-2.4, 22, 4.8, 3.4), '#ffe08a', 0.14); p(flatBox(-4, 21, 8, 1), '#2a2733', 0.18); p([[-3.2, 25.4], [3.2, 25.4], [0, 28.6]], '#d5402f', 0.18)
  })],
  ['This one is yours. The mailbox is by the way in', cut((p) => {
    p([...curve(0, 20, 7, -0.17, 0.5, 18), ...curve(0, 20, 2.8, -0.1, 0.5, 12).reverse(), [-2.4, 14.6], [-2.4, 9], [2.4, 9], [2.4, 12.2]], '#ffc93a'); p(curve(0, 4, 3, 0, 1, 18), '#ffc93a'); p(flatBox(-7, 0, 14, 0.9), '#2a2733', 0.1)
  })],
]
/** Lies on something, from z to the back. */
const lies = (q: Solid, x: number, y: number, z: number, w: number, d: number, c: T.Color) => poly(q, [[x, y, z], [x + w, y, z], [x + w, y, z - d], [x, y, z - d]], c)
const table: Draw = (q, f) => {
  box(q, -6, 2.9, -2.6, 12, 0.3, 5.2, PLY)
  for (const x of [-4.4, 4.4]) for (const z of [-2, 2]) rod(q, [x, 2.9, z * 0.4], [x * 1.1, 0, z], 0.4, PLANK)
  lies(q, -5.4, 3.26, 2.1, 7, 4.2, paint('#3f6fae'))
  // a plan: most of a world, and one thing to walk to
  for (let i = 1; i < 7; i++) f.line([-5.4 + i, 3.3, 2.1], [-5.4 + i, 3.3, -2.1])
  for (let i = 1; i < 4; i++) f.line([-5.4, 3.3, 2.1 - i], [1.6, 3.3, 2.1 - i])
  const c = curve(-1.9, 0, 1.6, 0, 0.7, 16).map(([x, z]): Corner => [x, 3.34, z])
  c.slice(1).forEach((p, i) => rod(q, c[i], p, 0.12, CHALK))
  lies(q, 2.4, 3.26, 1.8, 2.6, 3.2, CHALK); for (let i = 0; i < 5; i++) f.line([2.7, 3.3, 1.3 - i * 0.5], [4.6 - (i % 2) * 0.6, 3.3, 1.3 - i * 0.5])
  can(q, 5.2, 3.2, -1.7, 0.36, 0.8, paint('#d5402f'), 10); [YELLOW, paint('#3d8f8a'), CHALK].forEach((p, i) => rod(q, [5.1 + i * 0.12, 3.4, -1.7], [4.9 + i * 0.3, 5, -1.8 + i * 0.1], 0.12, p))
}
const tap: Draw = (q) => {
  const [blue, red] = ['#3f8fc0', '#d5402f'].map(paint)
  box(q, -1.6, 0, -1.6, 3.2, 0.7, 3.2, paint('#b8bcc8')); rod(q, [0, 0.6, -0.6], [0, 4, -0.6], 0.5, blue); rod(q, [0, 3.8, -0.6], [0, 3.8, 0.8], 0.44, blue); rod(q, [0, 3.9, 0.8], [0, 3.2, 0.8], 0.4, blue)
  rod(q, [-0.8, 4.4, -0.6], [0.8, 4.4, -0.6], 0.2, red); rod(q, [0, 4.4, -1.4], [0, 4.4, 0.2], 0.2, red)
}
const power: Draw = (q, f) => {
  box(q, -2.4, 0, -1.2, 4.8, 7, 2.4, paint('#8fa08a')); box(q, -2.7, 7, -1.5, 5.4, 0.5, 3, paint('#74866f'))
  for (const x of [-1.9, 0.1]) { box(q, x, 1, 1.2, 1.8, 2.2, 0.3, BLACK); for (const o of [0.5, 1.2]) q.line([x + o, 2, 1.54], [x + o, 2.5, 1.54]) }
  poly(q, [[0, 6.4, 1.26], [-0.9, 4.8, 1.26], [0.9, 4.8, 1.26]], YELLOW); q.line([0.1, 6, 1.32], [-0.2, 5.5, 1.32], [0.2, 5.5, 1.32], [-0.1, 5, 1.32]); f.line([0, 4.2, 1.24], [0, 0, 1.24])
}

export const yours: Maker = (s, a) => {
  const w = worksAt('yours')!
  const b = set(s, a, w, {
    sky: {
      // white all around, and one patch of blue that somebody couldn't leave alone
      bands: [['#f3efe6', 0.5], ['#fbf8f0', 1]], coat: '#e9e3d6',
      until: (t) => 72 + 8 * Math.sin(t * 3) + 6 * Math.sin(t * 7 + 1),
      more: (q, on) => {
        const n = 34
        const p = Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; const r = 1 + 0.12 * Math.sin(t * 5) + (i % 2 ? 0.07 : -0.05); return on(0.36 + (Math.cos(t) * 26 * r) / SET.r, 47 + Math.sin(t) * 19 * r, 0.6) })
        p.forEach((c, i) => q.triangles([on(0.36, 47, 0.6), c, p[(i + 1) % n]], paint('#7cc6ea')))
        cloud(q, 0.33, 48, 7, CHALK, 1.4)
        // where the others would go, in pencil
        for (const [t, y, r] of [[-0.8, 52, 13], [-1.9, 46, 15], [1.7, 48, 14], [2.6, 54, 12]]) cloud(q, t, y, r * 0.8, null, 0.4)
      },
    },
    sign: [-38, -24, 0.62], lunch: [44, -22], painter: 0.5,
    cones: [[-12, -34], [12, -34], [-52, -76], [52, -76], [-30, -122], [30, -122]],
    crew: [
      foreman('Level, dry, paid for. All it needs is what it is', 'People say that they have no ideas, and then they tell me one', 'If nobody comes, I will put in a pond'),
      { name: 'Level', shape: 'squid', skin: '#c98fb8', wear: '#4f8f8a', lines: ['I made it flat. That took a year. Please don’t put a hill on it. Or do, I can start again', 'One line that says what it is. One thing to walk to. That is all we ever start with', 'It need not be a game. The one with the shoes is just the earth, on a bad day'] },
      { name: 'Dot, who asks', shape: 'bowl', skin: '#8fb0e0', wear: '#ffc93a', lines: ['There is a lever down there. It shows what others came up with', 'The box takes four hundred letters. The best ones needed twelve', 'All of this is open. You can also bring your own shovel'] },
    ],
    heaps: [[boards, -54, -58, 0.4, 4], [sacks, 37, -108, -0.5, 4.4], [buckets('#7cc6ea', '#fff8ea', '#ffc93a', '#e8674a', '#5fae62'), 24, -48, 0.2, 2.8]],
    spots: [[-26, -84, 2.2], [26, -84, -2.2]],
  })
  const { still, signs, shine } = b

  // ---------- the lot ----------
  const { z: Z, w: W, d: D } = LOT
  still.put(slab(0, Z, W + 8, D + 8, made('concrete', '#cfc6b4', { wear: 0 }), 0.08))
  still.put(slab(0, Z, W, D, made('concrete', '#e6e1d6', { wear: 0, size: 8 }), 0.3))
  still.put((q, f) => {
    // a grid, a stake every few steps, and tape between them
    for (let i = 1; i < 8; i++) f.line([-W / 2 + (i * W) / 8, 0.33, Z - D / 2], [-W / 2 + (i * W) / 8, 0.33, Z + D / 2])
    for (let i = 1; i < 7; i++) f.line([-W / 2, 0.33, Z - D / 2 + (i * D) / 7], [W / 2, 0.33, Z - D / 2 + (i * D) / 7])
    const [x1, z0, z1] = [W / 2 + 2, Z - D / 2 - 2, Z + D / 2 + 2]
    // from the way in, once around the back, and to the way in again
    const spots: [number, number][] = [[14, z1], [x1, z1], [x1, Z], [x1, z0], [16, z0], [-16, z0], [-x1, z0], [-x1, Z], [-x1, z1], [-14, z1]]
    spots.forEach(([x, z], i) => {
      box(q, x - 0.25, 0, z - 0.25, 0.5, 3.6, 0.5, PLANK); box(q, x - 0.3, 3.2, z - 0.3, 0.6, 0.5, 0.6, paint('#d5402f'))
      const n = spots[i + 1]
      if (!n) return
      const m: Corner = [(x + n[0]) / 2, 2.3, (z + n[1]) / 2]
      for (const [u, v] of [[[x, 3, z], m], [m, [n[0], 3, n[1]]]] as [Corner, Corner][]) poly(q, [u, v, [v[0], v[1] + 0.4, v[2]], [u[0], u[1] + 0.4, u[2]]], YELLOW)
    })
    // a house and a sea, as chalk has them
    const chalk = (p: [number, number][], c: T.Color) => p.slice(1).forEach(([x, z], i) => rod(q, [p[i][0], 0.34, p[i][1]], [x, 0.34, z], 0.36, c))
    chalk([[-40, -56], [-24, -56], [-24, -72], [-40, -72], [-40, -56]], CHALK); chalk([[-34, -56], [-34, -53], [-30, -53], [-30, -56]], CHALK); chalk([[-40, -65], [-24, -65]], CHALK)
    chalk(Array.from({ length: 30 }, (_, i) => { const t = (i / 29) * Math.PI * 2; return [33 + Math.cos(t) * (9 + Math.sin(t * 3)), -65 + Math.sin(t) * (6.6 + Math.cos(t * 4) * 0.8)] }), paint('#5fb0d8'))
  })
  const floor = (text: string, x: number, z: number, high: number) => signs.push({ text, high, ink: '#7a849c', at: [x, 0.36, z], lean: -Math.PI / 2, hand: true })
  floor('HOUSE?', -32, -61, 2.6); floor('SEA?', 33, -65, 3.8); floor('YOU ARE HERE. NOTHING ELSE IS', 0, -44, 1.8)

  // ---------- water, power, and a table ----------
  still.put(tap, -20, 0.3, -52, 0.4); s.put(new T.Group(), -20, -52, 0, 1.8)
  let runs = 0
  const drops = [0, 1, 2].map((i) => ({ i, g: new Pile().put((q) => orb(q, 0, 0, 0, 0.2, paint('#7cc6ea'), 6, 1.5)).build(s.root, { lit: true }) }))
  s.turns.push((dt, t) => { runs = Math.max(0, runs - dt); for (const { g, i } of drops) { g.visible = runs > 0; const k = (t * 1.7 + i / 3) % 1; g.position.set(-20 + Math.sin(0.4) * 0.8, 3.3 - k * k * 2.3, -52 + Math.cos(0.4) * 0.8) } })
  s.act(-19, -48.5, 4.5, 'E: turn the tap', () => { runs = 5; a.sound.pour(); say('Water. As promised') })
  still.put(power, 20, 0.3, -52, -0.4); s.put(new T.Group(), 20, -52, 0, 2.6)
  shine.put((q) => orb(q, 0, 8.2, 0, 0.6, paint('#8fe08a'), 8), 20, 0, -52)
  s.act(19, -48.4, 4.5, 'E: listen to the power', () => { a.sound.sing(117, 1.2, 0.6); say('It hums a B flat. Whoever builds here gets that for free') })
  still.put(table, 0, 0.3, -56); s.wall(0, -56, 12, 5.2, 3.4)
  s.act(0, -51.4, 5.5, 'E: read the plan', () => { a.sound.scratch(); say(pick(['1. One line that says what it is. 2. One thing to walk to. 3. The rest comes by itself', 'It is all open: github.com/flagon-io/exoverse, and docs/worlds.md says how', 'No shovel? Put it into the mailbox. Somebody reads all of them'])) })
  // how it is done, on a board of its own
  const [hx, hz, ht] = [24, -32, -0.5]
  still.put((q) => { for (const x of [-7, 7]) rod(q, [x, 0, -0.3], [x, 14, -0.3], 0.7, PLANK); box(q, -9, 3.4, 0, 18, 11, 0.4, CHALK); stripes(q, -8.7, 13, 0.46, 17.4, 1.1) }, hx, 0, hz, ht)
  ;([['HOW TO MAKE ONE', 1.7, '#d5402f'], ['1. Say what it is, in one line', 1.3, '#2a2733'], ['2. Think of one thing to walk to', 1.3, '#2a2733'], ['3. Tell the mailbox, or build it:', 1.3, '#2a2733'], ['github.com/flagon-io/exoverse', 1.2, '#2f6b8a']] as const).forEach(([text, high, ink], i) => signs.push({ text, high, ink, at: [hx + Math.sin(ht) * 0.46, 11.6 - i * 1.75, hz + Math.cos(ht) * 0.46], turn: ht, most: 16.6 }))
  s.wall(hx, hz, 18, 1.4, 14, (-ht * 180) / Math.PI)

  // ---------- what others thought of ----------
  const HALF = SLOT.w / 2
  still.put((q) => {
    // the slot that they come up through, and its frame
    lies(q, -HALF - 4, 0.36, 0.9, SLOT.w + 8, 2.4, BLACK)
    for (const z of [0.9, -3]) box(q, -HALF - 4, 0.3, z, SLOT.w + 8, 0.9, 1.6, PLANK)
    stripes(q, -HALF - 4, 0.34, 2.56, SLOT.w + 8, 0.84)
    for (const x of [-HALF - 5, HALF + 3.6]) { box(q, x, 0.3, -3, 1.4, 5, 5.5, PLANK); q.add(new T.CylinderGeometry(1.5, 1.5, 0.6, 14).rotateZ(Math.PI / 2).translate(x + 0.7, 6, -0.2), STEEL, 40) }
  }, 0, 0, SLOT.z)
  s.wall(0, SLOT.z - 0.3, SLOT.w + 11, 5.6, 5)
  const shapes = IDEAS.map(([, draw]) => { const g = new T.Group(); g.position.z = SLOT.z - 0.6; s.root.add(g); new Pile().put(draw).build(g); return g })
  const lever = new T.Group()
  lever.position.set(-15, 1.6, SLOT.z + 11)
  s.root.add(lever)
  new Pile().put((q) => { rod(q, [0, 0, 0], [0, 4, 0], 0.36, STEEL); orb(q, 0, 4.3, 0, 0.6, paint('#d5402f'), 10) }).build(lever)
  still.put((q) => { box(q, -1.2, 0.3, -1.5, 2.4, 1.6, 3, BLACK); stripes(q, -1.2, 0.5, 1.54, 2.4, 0.8) }, -15, 0, SLOT.z + 11); s.put(new T.Group(), -15, SLOT.z + 11, 0, 1.6)
  /** How far down one goes, so that nothing of it is left to see. */
  const DEEP = 33
  let [now, next, high, pulled] = [0, 0, 1, 0]
  s.turns.push((dt, t) => {
    pulled = Math.max(0, pulled - dt * 1.4)
    lever.rotation.x = -0.5 + 1.1 * Math.sin(pulled * Math.PI)
    if (now !== next) { high = Math.max(0, high - dt * 0.9); if (!high) now = next } else if (high < 1) { high = Math.min(1, high + dt * 0.55); if (high >= 1) { a.sound.clang(0.25); say(IDEAS[now][0]) } }
    const k = high * high * (3 - 2 * high)
    shapes.forEach((g, i) => { g.visible = i === now && high > 0.01; g.position.y = 0.4 - DEEP * (1 - k) })
    // cardboard that is on its way shakes a little
    shapes[now].rotation.z = Math.sin(t * 13) * 0.006 * (1 - high)
  })
  const busy = () => now !== next || high < 1
  s.act(-15, SLOT.z + 14.5, 5, () => (busy() ? 'Something is on its way' : 'E: pull the lever'), () => { if (busy()) return; pulled = 1; a.sound.tock(0.8); next = (now + 1) % IDEAS.length })
  b.done()
}
