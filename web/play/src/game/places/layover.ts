/**
 * The Layover: a rest stop behind the moon that has been open since before there were people. A nave of a hall, with an old stone foot that
 * somebody else laid, a glass roof, and a window at its end as high as a church, full of the moon and of everybody who is coming and going.
 * One comes in at the top of the stairs and sees all of it. Everything one needs is down on the floor, where colored lines lead to it.
 *
 *   x: across, from -W to W. z: from the airlock in the south (S) to the window in the north (N). Floors at 0, TERRACE, FIRST and SECOND.
 *   What stands in it is in worlds/layoverparts.ts, and the ships are in worlds/hulls.ts.
 */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { HARK, TUNING } from '@/rules/story/assembly'
import { TOKEN } from '@/rules/space/inns'
import { BUILT } from '@/rules/story/journey'
import { past, wants, WEEKEND } from '@/rules/story/story'
import { veiled } from '@/rules/base/tongues'
import { made } from '@/engine/paint/finishes'
import { giant } from '@/scene/people/giants'
import { still } from '@/scene/earth/land'
import { late } from './late'
import { deed, did, speak, story } from '@/state/story'
import { chairs } from '@/game/places/layover/chairs'
import { startAirlock } from '@/game/places/layover/airlock'
import { heard, signed } from '@/scene/people/tongue'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar, ring } from '@/scene/space/surface'
import { buy, type Maker, pick } from './towns'
import { can, orb } from '@/scene/kit/exoparts'
import { hull, type Kind, passing } from '@/scene/kit/hulls'
import { atDistance, box, crowd, type Draw, letter, loop, paint, Pile, poly, posed, say as tell, sheet, type Sign, troupe, vivid } from '@/scene/kit/kit'
import { bag, bench, bob, capsules, cart, crouch, dial, HANDS, info, kitchen, lamp, liner, lockers, scope, POSTERS, poster, shop, surprise, trolley, workshop } from '@/game/places/layover/layoverparts'

export const HALL = { W: 76, N: -176, S: 44, TERRACE: 14, FIRST: 20, SECOND: 38, rail: 50, rail2: 62, spring: 50, top: 100 }
const { W, N, S, TERRACE, FIRST, SECOND, rail: R1, rail2: R2, spring: SPRING, top: TOP } = HALL
/** Where the window has its balcony, how wide the stairs are, and between which spots along z the kitchen and the garage open up. */
const [BALCONY, STAIR, FOOD, BAY] = [-158, 16, [-130, -46], [-110, -44]] as const
/** From the window on: the third is the one that is open. */
const GATES = [-164, -143, -122]
const [PETROL, NIGHT, TEAL, CREAM, BRASS, RED, INK, STEEL, STONE, GOLD, BLUE] = ['#1f4a5c', '#15303f', '#2f8f8c', '#f1e4c8', '#d9a03c', '#d5402f', '#23202b', '#aab3bc', '#93877a', '#ffc24a', '#4d86b8'].map(paint)
const [WARM, WHITE, PINK, LAMP] = ['#ffdf9a', '#fff6d8', '#ff6f91', '#ffc766'].map(paint)
const DARK = '#15222d'
const PLATED = made('plates', CREAM, { size: 2, wear: 1 })
const OLD = made('ashlar', STONE, { size: 3, wear: 3 })
const TILED = made('tile', TEAL, { size: 2, wear: 2 })
/** The vault: a half circle that was pressed a little, by how far around it one is. */
const vault = (a: number, z: number, more = 0): Corner => [Math.cos(a) * (W + more), SPRING + Math.sin(a) * (TOP - SPRING + more), z]
const LINES = [
  'You want the diagnosis or the price? They are the same number', 'I had one in here last week with a trash can for an engine. Oh. It is you', 'Never listen to a noise. That is how they get to you',
  'I have eight arms and one good wrench', 'Gate 3 is quiet now. I do not like it. I liked complaining about it',
]

export const layover: Maker = function* (s, around) {
  const { go, leave, docked, sound } = around
  s.roof(TOP - 3)
  // whoever hasn't had their headset tuned hears it, and that is all
  const say = (text: string) => tell(heard(text))
  const signs: Sign[] = []
  const [floor, west, east, north, south, roof, out, shine, bright, dim] = Array.from({ length: 10 }, () => new Pile())
  const dress = vivid(0.16)
  yield

  // ---------- the floor ----------
  const light = made('hex', '#e9dcc0', { size: 5, wear: 2 })
  const shade = made('hex', '#b3ab9d', { size: 5, wear: 2 })
  floor.put((q) => {
    q.flat(rect(-W, N, W * 2, S - N), () => 0, shade)
    // the light that falls through the roof, in the shape of the roof
    for (let i = 0; i < 9; i++) { const z = -14 - i * 18; q.flat([[-46, z - 13], [46, z - 13], [46, z], [-46, z]], () => 0.05, light) }
    for (const k of [-1, 1]) { q.prism(rect(k * 48.4 - 0.7, N + 1, 1.4, -N - 2), 0, 0.09, BRASS, BRASS, false); q.flat(rect(k * 63 - 10.4, N + 1, 20.8, -N - 2), () => 0.03, made('tile', '#8e9c98', { size: 5, wear: 2 })) }
    // a star where all ways begin, older than the tiles around it
    const at = (r: number, a: number, y = 0.13): Corner => [Math.sin(a) * r, y, -42 + Math.cos(a) * r]
    q.flat(ring(40, 11.5).map(([x, z]): Point => [x, z - 42]), () => 0.09, PETROL)
    q.line(...Array.from({ length: 41 }, (_, i) => at(11.5, (i / 40) * Math.PI * 2)))
    for (let i = 0; i < 16; i++) { const [a, l] = [(i / 16) * Math.PI * 2, i % 4 === 0 ? 10.8 : i % 2 ? 5 : 8]; for (const k of [-1, 1]) q.triangles([at(l, a), at(2.4, a + k * 0.32), at(0.1, a)], i % 4 === 0 ? (k > 0 ? GOLD : BRASS) : k > 0 ? CREAM : STONE) }
  })
  yield
  // three lines, for whoever can't read
  const way = (q: Solid, points: Point[], c: T.Color, y: number) => {
    const p = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'catmullrom', 0.12).getPoints(points.length * 9)
    for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; const l = a.distanceTo(b) || 1; const [u, v] = [(-(b.z - a.z) / l) * 0.8, ((b.x - a.x) / l) * 0.8]; q.triangles([[a.x + u, y, a.z + v], [a.x - u, y, a.z - v], [b.x - u, y, b.z - v], [a.x + u, y, a.z + v], [b.x - u, y, b.z - v], [b.x + u, y, b.z + v]], c) }
  }
  floor.put((q) => {
    way(q, [[3, -29], [3, -48], [6, -100], [22, -138], [48, -160], [66, GATES[0]]], RED, 0.17)
    way(q, [[-3, -29], [-3, -46], [-22, -50], [-44, -62], [-53, -78]], GOLD, 0.17)
    way(q, [[6, -29], [8, -32], [44, -33], [58, -44], [66, -62]], BLUE, 0.17)
  })
  for (const [text, x, z, turn, ink] of [['GATES', 5, -74, 0, '#d5402f'], ['FOOD', -18, -46.6, 0.2, '#c98a1c'], ['REPAIRS', 27, -30.4, 0, '#33658f']] as const) signs.push({ text, high: 2.6, ink, at: [x + (text === 'GATES' ? 5.6 : 0), 0.21, z], turn, lean: -Math.PI / 2 })
  yield

  // ---------- walls: stone that was here before, tiles from later, and plates from after that ----------
  /** A wall along x that looks to +z, from u0 to u1. */
  const wall = (u0: number, u1: number, y0 = 0, y1 = SPRING): Draw => (q) => {
    const w = u1 - u0
    for (const [a, b, c] of [[0, 11, OLD], [11, 19, TILED], [19, 100, PLATED]] as const) if (y0 < b && y1 > a) q.prism(rect(u0, -1.2, w, 1.2), Math.max(a, y0), Math.min(b, y1), c, c, false)
    if (y0 <= 11 && y1 > 11) box(q, u0, 10.6, -0.2, w, 1, 0.8, STONE, false); if (y0 <= 19 && y1 > 19) box(q, u0, 18.7, -0.2, w, 0.7, 0.5, BRASS, false)
  }
  const sides = [[west, -W, Math.PI / 2, FOOD], [east, W, -Math.PI / 2, BAY]] as const
  for (const [pile, x, turn, [a, b]] of sides) {
    const u = (z: number) => (x < 0 ? -z : z)
    const part = (z0: number, z1: number, y0 = 0, y1 = SPRING) => pile.put(wall(Math.min(u(z0), u(z1)), Math.max(u(z0), u(z1)), y0, y1), x, 0, 0, turn)
    part(N, a); part(b, S)
    if (x < 0) part(a, b, 19)
    s.wall(x + Math.sign(x) * 0.6, (N + a) / 2, 1.2, a - N, TOP); s.wall(x + Math.sign(x) * 0.6, (b + S) / 2, 1.2, S - b, TOP)
    // columns, and at the foot of each somebody who has held it up all this time
    for (let i = 0; i <= 10; i++) {
      const z = S - i * 22
      if (z < a - 1 || z > b + 1 || x < 0 || i === 10) pile.put((q) => {
        if (z > a - 1 && z < b + 1) return void box(q, -1.6, 19, 0, 3.2, 31, 1.4, CREAM)
        box(q, -2.2, 9, 0, 4.4, 41, 2.2, PLATED); box(q, -2.8, 46.6, 0, 5.6, 3.4, 3, BRASS); box(q, -2.6, 8.2, 0, 5.2, 1.8, 3, STONE)
      }, x, 0, z, turn)
      if (z < 0 && z > N + 3 && !(z > a - 1 && z < b + 1)) { pile.put(crouch(i + (x > 0 ? 5 : 0)), x - Math.sign(x) * 1.6, 0, z, turn); s.wall(x - Math.sign(x) * 1.8, z, 3.8, 5, 9) }
    }
  }
  yield
  // the south: the airlock, and over it the name of the place, for whoever turns around
  south.put((q, f) => {
    // around the round door, whose frame covers the corners
    wall(-W, -7.4, TERRACE, SPRING)(q, f); wall(7.4, W, TERRACE, SPRING)(q, f); wall(-7.4, 7.4, TERRACE + 15.4, SPRING)(q, f)
    const arch = Array.from({ length: 25 }, (_, i): Corner => { const [x, y] = vault((i / 24) * Math.PI, 0); return [x, y, -0.6] })
    for (let i = 1; i < 25; i++) q.triangles([[0, SPRING, -0.6], arch[i - 1], arch[i]], i % 2 ? PETROL : paint('#255567'))
    for (let i = 1; i < 24; i++) f.line([0, SPRING, -0.5], [arch[i][0], arch[i][1], -0.5])
    box(q, -W, SPRING - 1.4, -0.4, W * 2, 2.2, 1.4, BRASS)
    // a round door in steel, with teeth, and a frame that has been hit before
    q.add(new T.TorusGeometry(9, 1.7, 10, 32).translate(0, TERRACE + 8, 0.4), BRASS, 34);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; q.add(new T.CylinderGeometry(0.4, 0.4, 0.5, 8).rotateX(Math.PI / 2).translate(Math.sin(a) * 9, TERRACE + 8 + Math.cos(a) * 9, 2), INK, 40) }
    box(q, -10.5, TERRACE, 0, 21, 0.5, 4.6, made('plates', '#6f7883', { wear: 2 }))
  }, 0, 0, S, Math.PI)
  const gate = startAirlock(s, { floor: TERRACE, at: S }, sound)
  bright.put((q) => { for (let i = 0; i < 26; i++) { const [x, y] = vault((i / 25) * Math.PI, 0, -4); orb(q, x, y, 0.4, 0.8, i % 2 ? LAMP : PINK, 7) } }, 0, 0, S, Math.PI)
  signs.push({ text: 'THE LAYOVER', high: 25, ink: '#ffe9b8', at: [0, 73, S - 1.6], turn: Math.PI }, { text: 'OPEN. IT HAS NEVER BEEN ANYTHING ELSE', high: 5, ink: '#ff8fa8', at: [0, 57.6, S - 1.6], turn: Math.PI }, { text: 'YOUR SHIP. PROBABLY', high: 2, ink: '#ffb84a', under: DARK, at: [0, TERRACE + 20.4, S - 2.4], turn: Math.PI })
  yield
  // posters, from an office that has since moved
  POSTERS.forEach(([title, line, sky, ground, ball], i) => {
    const x = [-56, -34, 34, 56][i]
    south.put(poster([sky, ground, ball].map(paint), i), x, TERRACE + 5, S, Math.PI)
    signs.push({ text: title, high: 3.4, ink: '#fff3d6', at: [x, TERRACE + 9.4, S - 0.75], turn: Math.PI, most: 14 }, { text: line, high: 1.4, ink: '#fff3d6', at: [x, TERRACE + 6.9, S - 0.75], turn: Math.PI, most: 14 })
    south.put(bench, x, TERRACE, S - 4, Math.PI); s.walls.push({ x, z: S - 4, w: 9, d: 2.4, turn: 0, high: TERRACE + 1.6 })
  })
  s.wall(0, S + 0.4, W * 2, 1.6, TOP)
  s.act(0, S - 3, 7, () => (docked?.() ?? true ? 'E: back to your ship' : 'E: go home, through the door for people without a ship'), leave)
  yield

  // ---------- where one comes in ----------
  s.floors.push({ x: 0, z: S / 2, w: W * 2, d: S, turn: 0, y: TERRACE })
  south.put((q) => {
    q.flat(rect(-W, 0, W * 2, S), () => TERRACE, made('tile', '#cfc3aa', { size: 5, wear: 2 }))
    q.prism(rect(-9, 1, 18, S - 6), TERRACE, TERRACE + 0.07, made('checker', RED, { size: 1, wear: 2 }), RED, false)
    for (const k of [-1, 1]) q.prism(rect(k * 9.6 - 0.5, 1, 1, S - 6), TERRACE, TERRACE + 0.09, BRASS, BRASS, false)
    // its front, down to the hall
    for (const k of [-1, 1]) { const x = k < 0 ? -W : STAIR + 1.4; const w = W - STAIR - 1.4; box(q, x, 0, -0.2, w, TERRACE, 0.6, OLD, false); box(q, x, TERRACE - 1.6, -0.9, w, 1.8, 1.4, BRASS) }
  })
  yield
  // the stairs, with a runner that was red once
  const [STEPS, DEEP] = [20, 28]
  south.put((q, f) => {
    const step = made('ashlar', '#cdbfa6', { size: 1.5, wear: 3 })
    for (let i = 0; i < STEPS; i++) {
      const [y, z0, z1] = [TERRACE - (i * TERRACE) / STEPS, -(i * DEEP) / STEPS, -((i + 1) * DEEP) / STEPS]
      const h = TERRACE / STEPS
      for (const [x0, x1, c] of [[-STAIR, -7, step], [-7, 7, i % 2 ? RED : paint('#bf3627')], [7, STAIR, step]] as const) { q.triangles([[x0, y - h, z0], [x1, y - h, z0], [x1, y - h, z1], [x0, y - h, z0], [x1, y - h, z1], [x0, y - h, z1]], c); q.triangles([[x0, y - h, z0], [x1, y - h, z0], [x1, y, z0], [x0, y - h, z0], [x1, y, z0], [x0, y, z0]], c) }
      f.line([-STAIR, y, z0], [STAIR, y, z0])
    }
    for (const k of [-1, 1]) {
      const x = k * (STAIR + 0.9)
      q.prism([[x - 0.9, -DEEP - 2.6], [x + 0.9, -DEEP - 2.6], [x + 0.9, -DEEP], [x - 0.9, -DEEP]], 0, 5, STONE, OLD); orb(q, x, 6.4, -DEEP - 1.3, 1.5, BRASS, 14)
      for (const e of [-0.9, 0.9]) poly(q, [[x + e, 0, -DEEP], [x + e, 0, 0], [x + e, TERRACE + 3.2, 0], [x + e, 3.2, -DEEP]], OLD)
      poly(q, [[x - 0.9, 3.2, -DEEP], [x + 0.9, 3.2, -DEEP], [x + 0.9, TERRACE + 3.2, 0], [x - 0.9, TERRACE + 3.2, 0]], BRASS)
    }
  })
  s.floors.push({ x: 0, z: -DEEP / 2, w: STAIR * 2 + 2, d: DEEP, turn: 0, y: TERRACE / 2, slope: TERRACE / DEEP })
  for (const k of [-1, 1]) { for (let i = 0; i < 7; i++) s.wall(k * (STAIR + 0.9), -DEEP + (i + 0.5) * (DEEP / 7), 1.8, DEEP / 7, ((i + 1) / 7) * TERRACE + 3); s.wall(k * (STAIR + 0.9), -DEEP - 1.3, 1.8, 2.6, 5) }
  yield

  // ---------- rails ----------
  /** A rail from one spot to another, on a floor: brass on top, glass below, and one can't fall over it. */
  const panes: number[] = []
  const railing = (pile: Pile, [x0, z0]: Point, [x1, z1]: Point, y: number, up = true) => {
    const l = Math.hypot(x1 - x0, z1 - z0)
    const turn = Math.atan2(-(z1 - z0), x1 - x0)
    pile.put((q, f) => {
      const n = Math.max(1, Math.round(l / 7))
      for (let i = 0; i <= n; i++) box(q, (i * l) / n - 0.18, 0, -0.18, 0.36, 3.5, 0.36, BRASS, false)
      box(q, 0, 3.4, -0.28, l, 0.42, 0.56, BRASS); f.line([0, 0.5, 0.04], [l, 0.5, 0.04]); f.line([0, 2.9, 0.04], [l, 2.9, 0.04])
    }, x0, y, z0, turn)
    panes.push(x0, y + 0.5, z0, x1, y + 0.5, z1, x1, y + 2.9, z1, x0, y + 0.5, z0, x1, y + 2.9, z1, x0, y + 2.9, z0)
    if (up) s.walls.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: l, d: 0.7, turn: (-turn * 180) / Math.PI, low: y - 1, high: y + 3.4 })
  }
  for (const k of [-1, 1]) {
    railing(south, [Math.min(k * (STAIR + 2), k * 55), -0.3], [Math.max(k * (STAIR + 2), k * 55), -0.3], TERRACE)
    railing(south, [Math.min(k * 71, k * W), -0.3], [Math.max(k * 71, k * W), -0.3], TERRACE)
    s.wall(k * (STAIR + 1 + W) / 2, -0.3, W - STAIR - 1, 0.8, TERRACE - 0.6)
  }
  yield

  // ---------- the galleries, and a balcony along the window ----------
  s.decks.push((x, z) => {
    const a = Math.abs(x)
    const found: number[] = []
    if (a < W && z > N && z < -12 && (a > R1 || z < BALCONY + 0.5)) found.push(FIRST)
    if (a < W && ((a > R2 && z > N && z < -30) || (a > 53 && a <= R2 && z > -104 && z < -95.5))) found.push(SECOND)
    return found
  })
  const slab = (pile: Pile, x0: number, x1: number, z0: number, z1: number, y: number, inner: 'x' | 'z', edge: number, top: T.Color) => pile.put((q) => {
    q.flat(rect(x0, z0, x1 - x0, z1 - z0), () => y, top)
    q.flat(rect(x0, z0, x1 - x0, z1 - z0), () => y - 2.4, NIGHT, true)
    // the band along its edge, which is where all the signs are
    if (inner === 'x') box(q, edge - 0.5, y - 3.6, z0, 1, 3.7, z1 - z0, PETROL); else box(q, x0, y - 3.6, edge - 0.5, x1 - x0, 3.7, 1, PETROL)
    for (const v of [y - 3.7, y - 0.3]) if (inner === 'x') box(q, edge - 0.7, v, z0, 1.4, 0.45, z1 - z0, BRASS, false); else box(q, x0, v, edge - 0.7, x1 - x0, 0.45, 1.4, BRASS, false)
  })
  yield
  // beams under it, and pipes that go to where the soup is
  const under = (pile: Pile, x0: number, x1: number, z0: number, z1: number, y: number) => pile.put((q) => {
    for (let z = Math.ceil(z0 / 11) * 11 + 5.5; z < z1; z += 11) box(q, x0, y - 3.5, z - 0.6, x1 - x0, 1.1, 1.2, TEAL)
    for (const [u, r, c] of [[0.3, 0.55, BRASS], [0.36, 0.35, RED], [0.72, 0.8, STEEL]] as const) { const x = x0 + (x1 - x0) * u; bar(q, [x, y - 4.1, z0 + 1], [x, y - 4.1, z1 - 0.5], r * 2, c) }
  })
  const carpet = made('tile', '#b9ae9a', { size: 5, wear: 2 })
  for (const [k, pile] of [[-1, west], [1, east]] as const) {
    const across = (a: number, b: number) => [Math.min(k * a, k * b), Math.max(k * a, k * b)] as const
    slab(pile, ...across(R1, W), BALCONY, -12, FIRST, 'x', k * R1, carpet)
    slab(pile, ...across(R2, W), N, -30, SECOND, 'x', k * R2, made('tile', '#8fa3a3', { size: 5, wear: 2 }))
    slab(pile, ...across(53, R2 - 0.5), -104, -96, SECOND, 'x', k * 53, made('tile', '#8fa3a3', { size: 5, wear: 2 }))
    under(pile, ...across(R1 + 1, W), BALCONY, -12, FIRST); under(pile, ...across(R2 + 1, W), N, -30, SECOND)
    railing(pile, [k * R1, BALCONY], [k * R1, -12], FIRST)
    railing(pile, [Math.min(k * R1, k * 55), -12.2], [Math.max(k * R1, k * 55), -12.2], FIRST); railing(pile, [Math.min(k * 71, k * W), -12.2], [Math.max(k * 71, k * W), -12.2], FIRST)
    for (const [a, b] of [[N + 1, -104], [-96, -30]]) railing(pile, [k * R2, a], [k * R2, b], SECOND)
    railing(pile, [k * 53, -104], [k * 53, -96], SECOND); for (const [x0, x1, z] of [[53, R2, -104], [59.4, R2, -96]]) railing(pile, [Math.min(k * x0, k * x1), z], [Math.max(k * x0, k * x1), z], SECOND)
    railing(pile, [Math.min(k * R2, k * W), -30.2], [Math.max(k * R2, k * W), -30.2], SECOND)
    // what holds the edge up: brass, and it opens like a palm
    for (let i = 0; i < 7; i++) { const z = -14 - i * 22 - (i ? 4 : 0); if (z < BALCONY) continue; pile.put((q) => { can(q, 0, 0, 0, 1.5, 1.2, STONE, 12, 1.2); can(q, 0, 1.2, 0, 0.62, 11.6, CREAM, 12, 0.5); can(q, 0, 12.4, 0, 0.8, 0.5, BRASS, 12); for (let n = 0; n < 6; n++) { const a = (n / 6) * Math.PI * 2; bar(q, [0, 12.6, 0], [Math.cos(a) * 2.4, 16.2, Math.sin(a) * 2.4], 0.36, BRASS) } }, k * 52, 0, z); s.walls.push({ x: k * 52, z, w: 2.4, d: 2.4, turn: 0, high: 16 }) }
    shine.put((q) => { for (let z = -20; z > BALCONY; z -= 11) for (const x of [59, 67]) q.flat(ring(10, 0.9).map(([a, b]): Point => [k * x + a, z + b]), () => FIRST - 2.45, WARM, true); for (let z = -38; z > N + 4; z -= 11) q.flat(ring(10, 0.8).map(([a, b]): Point => [k * 69 + a, z + b]), () => SECOND - 2.45, WARM, true) })
    bright.put((q) => { for (let z = -14; z > BALCONY; z -= 4) orb(q, k * (R1 - 0.7), FIRST - 4.1, z, 0.42, LAMP, 6); for (let z = -32; z > N + 4; z -= 4) orb(q, k * (R2 - 0.7), SECOND - 4.1, z, 0.42, LAMP, 6) })
  }
  slab(north, -W, W, N, BALCONY, FIRST, 'z', BALCONY, carpet)
  railing(north, [-R1, BALCONY], [-46, BALCONY], FIRST); railing(north, [-38, BALCONY], [38, BALCONY], FIRST); railing(north, [46, BALCONY], [R1, BALCONY], FIRST)
  bright.put((q) => { for (let x = -48; x <= 48; x += 4) if (Math.abs(Math.abs(x) - 42) > 3) orb(q, x, FIRST - 4.1, BALCONY + 0.7, 0.42, LAMP, 6) })
  for (const x of [-30, 0, 30]) { north.put((q) => { can(q, 0, 0, 0, 1.5, 1.2, STONE, 12, 1.2); can(q, 0, 1.2, 0, 0.62, 15, CREAM, 12, 0.5) }, x, 0, BALCONY - 2); s.walls.push({ x, z: BALCONY - 2, w: 2.4, d: 2.4, turn: 0, high: 16 }) }
  yield

  // ---------- stairs that move ----------
  /** Goes up along z. from, to: where, and how high. */
  const climb = (pile: Pile, x: number, wide: number, [z0, y0]: Point, [z1, y1]: Point, under: number | undefined) => {
    const [l, dir] = [Math.abs(z1 - z0), Math.sign(z1 - z0)]
    const slope = (y1 - y0) / l
    s.floors.push({ x, z: (z0 + z1) / 2, w: wide, d: l, turn: 0, y: (y0 + y1) / 2, slope: slope * dir })
    const at = (u: number): [number, number] => [z0 + dir * u, y0 + slope * u]
    const h = wide / 2
    pile.put((q, f) => {
      const n = Math.round(l / 1.5)
      for (let i = 0; i < n; i++) { const [[a, y], [b, v]] = [at((i * l) / n), at(((i + 1) * l) / n)]; q.triangles([[-h, v, a], [h, v, a], [h, v, b], [-h, v, a], [h, v, b], [-h, v, b]], i % 2 ? STEEL : paint('#98a2ac')); q.triangles([[-h, y, a], [h, y, a], [h, v, a], [-h, y, a], [h, v, a], [-h, v, a]], INK); f.line([-h, v, a], [h, v, a]) }
      for (const e of [-1, 1]) for (const d of [0, 0.7]) poly(q, [[e * (h + d), y0 - 0.2, z0], [e * (h + d), y1 - 2.6, z1], [e * (h + d), y1 + 2.8, z1], [e * (h + d), y0 + 2.8, z0]], TEAL)
      for (const e of [-1, 1]) bar(q, [e * (h + 0.35), y0 + 3.1, z0 - dir * 1.2], [e * (h + 0.35), y1 + 3.1, z1 + dir * 1.2], 0.9, INK)
      q.triangles([[-h - 0.7, y0 - 0.2, z0], [h + 0.7, y0 - 0.2, z0], [h + 0.7, y1 - 2.6, z1], [-h - 0.7, y0 - 0.2, z0], [h + 0.7, y1 - 2.6, z1], [-h - 0.7, y1 - 2.6, z1]], NIGHT)
    }, x, 0, 0)
    shine.put((q) => { for (const e of [-1, 1]) bar(q, [e * (h + 0.75), y0 + 1.6, z0], [e * (h + 0.75), y1 + 1.6, z1], 0.3, GOLD) }, x, 0, 0)
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const [z] = at(((i + 0.5) * l) / 6); s.walls.push({ x: x + e * (h + 0.35), z, w: 0.7, d: l / 6, turn: 0, low: under, high: y0 + ((i + 1) / 6) * (y1 - y0) + 2.4 }) }
  }
  for (const [k, pile] of [[-1, west], [1, east]] as const) {
    climb(pile, k * 63, 15, [0, TERRACE], [-12, FIRST], 7)
    climb(north, k * 42, 7, [BALCONY + 40, 0], [BALCONY, FIRST], undefined)
    climb(pile, k * 56.2, 5.4, [-62, FIRST], [-96, SECOND], FIRST - 1)
  }
  yield

  // ---------- the roof: ribs, and glass between them ----------
  roof.put((q, f) => {
    const n = 26
    for (let i = 0; i <= 10; i++) {
      const z = S - i * 22
      const wide = i % 10 ? 1.3 : 2
      for (let k = 0; k < n; k++) {
        const [a, b] = [(k / n) * Math.PI, ((k + 1) / n) * Math.PI]
        const [p, r, u, v] = [vault(a, z), vault(b, z), vault(b, z, -3.4), vault(a, z, -3.4)]
        const to = (c: Corner, d: number): Corner => [c[0], c[1], c[2] + d]
        q.triangles([to(v, -wide), to(u, -wide), to(u, wide), to(v, -wide), to(u, wide), to(v, wide)], BRASS)
        for (const d of [-wide, wide]) { q.triangles([to(p, d), to(r, d), to(u, d), to(p, d), to(u, d), to(v, d)], CREAM); q.line(to(v, d), to(u, d)) }
        if (k % 2) f.line(to(vault((a + b) / 2, z, -0.4), wide + 0.03), to(vault((a + b) / 2, z, -2.9), wide + 0.03))
      }
    }
    // solid as far up as somebody can throw something, and stars painted on it, for days when there are none
    for (let i = 0; i < 10; i++) for (const k of [-1, 1]) for (let j = 0; j < 5; j++) {
      const [z0, z1] = [S - i * 22 - 1.3, S - (i + 1) * 22 + 1.3]
      const [a, b] = [j * 0.125, (j + 1) * 0.125].map((e) => (k > 0 ? e : Math.PI - e))
      q.triangles([vault(a, z0), vault(a, z1), vault(b, z1), vault(a, z0), vault(b, z1), vault(b, z0)], j % 2 ? NIGHT : PETROL)
      for (const u of [0.25, 0.75]) { const [c, r, z] = [(a + b) / 2, (j + i) % 2 ? 1.5 : 1, z0 + (z1 - z0) * u]; const e = r / 60; poly(q, [vault(c, z - r, -0.3), vault(c + e, z, -0.3), vault(c, z + r, -0.3), vault(c - e, z, -0.3)], GOLD, false) }
    }
    for (const a of [0.625, 0.95, 1.26, Math.PI / 2, Math.PI - 1.26, Math.PI - 0.95, Math.PI - 0.625]) bar(q, vault(a, S, -0.8), vault(a, N, -0.8), a === Math.PI / 2 ? 2.2 : 1, a === Math.PI / 2 ? BRASS : PETROL)
    for (let i = 0; i < 30; i++) if (i % 3) { const z = S - i * 7.33; for (let k = 6; k < 26; k++) { const [a, b] = [k, k + 1].map((v) => (v / 32) * Math.PI); f.line(vault(a, z), vault(b, z)) } }
  })
  bright.put((q) => { for (let i = 1; i < 10; i++) for (let k = 1; k < 24; k++) { const [x, y, z] = vault((k / 24) * Math.PI, S - i * 22, -4); orb(q, x, y, z, 0.55, LAMP, 6) } })
  yield

  // ---------- the window ----------
  const GLASS = 1.4
  north.put((q) => {
    const rib = (a: Corner, b: Corner, w: number, c = PETROL) => bar(q, a, b, w, c)
    const on = (r: number, a: number): Corner => [Math.cos(a) * W * r, SPRING + Math.sin(a) * (TOP - SPRING) * r, N]
    for (const k of [-1, 1]) for (const [x, w] of [[25, 1.8], [50, 1.8]]) rib([k * x, 0, N], [k * x, SPRING, N], w)
    for (const x of [-62.5, -37.5, -12.5, 12.5, 37.5, 62.5]) rib([x, 0, N], [x, SPRING, N], 0.7)
    for (const [y, w] of [[GLASS, 1.8], [33, 0.7]]) rib([-W, y, N], [W, y, N], w); rib([-W, SPRING, N], [W, SPRING, N], 2.6, BRASS)
    // a fan over it, as over the door of a very large house
    for (let i = 1; i < 12; i++) rib(on(0.2, (i / 12) * Math.PI), on(1, (i / 12) * Math.PI), i % 3 ? 0.8 : 1.8)
    for (const [r, w] of [[0.2, 2], [0.62, 1.2], [0.985, 3]]) for (let i = 0; i < 32; i++) rib(on(r, (i / 32) * Math.PI), on(r, ((i + 1) / 32) * Math.PI), w, r === 0.62 ? PETROL : BRASS)
    box(q, -W, 0, N - 0.8, W * 2, GLASS, 1.6, OLD); for (const k of [-1, 1]) box(q, k * (W - 2) - 2, 0, N - 1, 4, SPRING, 2.4, PLATED)
  })
  s.wall(0, N, W * 2, 1.6, TOP)
  const pane = still(new T.MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: 0.035, depthWrite: false, side: T.DoubleSide }))
  const glass = new T.Mesh(new T.ShapeGeometry(new T.Shape(Array.from({ length: 33 }, (_, i) => { const [x, y] = vault((i / 32) * Math.PI, 0); return new T.Vector2(x, y) }).concat([new T.Vector2(-W, 0), new T.Vector2(W, 0)]))), pane)
  glass.position.z = N
  s.root.add(glass)
  const clear = still(new T.MeshBasicMaterial({ color: '#8fdce0', transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide }))
  s.act(-18, N + 5, 6, 'E: put a coin in the telescope, $1', buy(1, () => { sound.coin(); say(pick(['The back of the moon. Somebody has written on it, but it is not for you', 'You see somebody on another ship. They are looking at you, through one of these', 'A sock goes by. You follow it for a while', 'The line down in the hall, but much closer. It has not moved'])) }), FIRST)
  for (const x of [-18, 18]) north.put(scope, x, FIRST, N + 4, Math.PI)
  for (const x of [-60, -32, -4, 24, 52]) { north.put(bench, x + 4, FIRST, N + 9, Math.PI); s.walls.push({ x: x + 4, z: N + 9, w: 9, d: 2.4, turn: 0, low: FIRST - 1, high: FIRST + 1.6 }) }
  for (const x of [-20, 20]) { floor.put(bench, x, 0, N + 8, Math.PI); s.walls.push({ x, z: N + 8, w: 9, d: 2.4, turn: 0, high: 1.6 }) }
  yield

  // ---------- food ----------
  const [BX, BZ] = [-60, -88]
  west.put(kitchen, -W, 0, BZ, Math.PI / 2)
  shine.put((q) => { // two eyes in the hatch, and a fire under the pots
    for (const z of [-1, 1]) { q.add(new T.SphereGeometry(0.8, 12, 9).translate(z * 1.5 + 30, 8, -17.5), WHITE, 60); q.add(new T.SphereGeometry(0.34, 9, 7).translate(z * 1.5 + 30.2, 8, -16.8), INK, 60) }
    for (const x of [-24, -15, -6]) for (let i = 0; i < 3; i++) q.add(new T.ConeGeometry(0.7, 2, 6).translate(x - 1.4 + i * 1.4, 1.8, -11.6), i % 2 ? GOLD : paint('#ff7a3a'), 50)
    for (const x of [-34, -22, -10, 2, 14, 26]) q.flat(rect(x, -13, 7, 1), () => 15.4, WARM, true)
  }, -W, 0, BZ, Math.PI / 2)
  for (const z of FOOD) s.wall(-W - 9, z, 18, 1.2, 20)
  yield
  // the counter, all sixty feet of it
  west.put((q, f) => {
    box(q, -1.7, 0, -31, 3.4, 0.6, 62, INK); box(q, -1.4, 0.6, -30.8, 2.8, 3, 61.6, made('tile', RED, { wear: 1 })); box(q, -2.2, 3.6, -31.4, 4.6, 0.4, 62.8, STEEL); box(q, -2.3, 3.1, -31.5, 4.8, 0.45, 63, BRASS, false)
    for (let i = 0; i < 16; i++) { const z = -28.6 + i * 3.8; box(q, 1.42, 0.9, z - 1.3, 0.1, 2.1, 2.6, CREAM, false); f.line([1.56, 0.9, z - 1.3], [1.56, 3, z - 1.3], [1.56, 3, z + 1.3], [1.56, 0.9, z + 1.3]) }
    for (let i = 0; i < 14; i++) { const z = -28 + i * 4.3; can(q, 5, 0, z, 0.8, 0.2, STEEL); bar(q, [5, 0, z], [5, 2.3, z], 0.4, STEEL); can(q, 5, 2.3, z, 1.15, 0.55, i % 5 === 3 ? made('plaster', TEAL) : TEAL, 14) }
    for (let i = 0; i < 9; i++) { const z = -27 + i * 6.6; if (i % 3 === 0) { can(q, 0.6, 4, z, 0.34, 0.7, CREAM, 10); can(q, 0.6, 4.6, z, 0.28, 0.12, INK, 10) } else if (i % 3 === 1) { can(q, 0.4, 4, z, 0.6, 0.45, CREAM, 12, 0.95); can(q, 0.4, 4.4, z, 0.8, 0.1, paint(i % 2 ? '#8dc84a' : '#e58a3a'), 12) } else { can(q, 0.2, 4, z, 0.24, 1.1, RED, 8, 0.2); can(q, 0.8, 4, z + 0.8, 0.24, 1, GOLD, 8, 0.2) } }
    // a cake under glass that looks back, and a coffee machine with too many pipes
    can(q, 0, 4, 9, 1.4, 0.2, CREAM, 16); can(q, 0, 4.2, 9, 1, 1.1, paint('#ff9dc6'), 16); orb(q, 0.86, 4.9, 9.1, 0.27, WHITE); orb(q, 1.1, 4.9, 9.1, 0.12, INK, 6)
    box(q, -1.5, 4, -10, 2.8, 4.4, 8, STEEL); box(q, -1.7, 8.2, -10.2, 3.2, 0.5, 8.4, BRASS); for (let i = 0; i < 6; i++) { q.add(new T.TorusGeometry(1, 0.2, 7, 14, Math.PI).rotateY(i % 2 ? 0.5 : -0.4).translate(-0.2, 8.6 + (i % 2) * 0.4, -9 + i * 1.3), i % 2 ? RED : BRASS, 60); can(q, 1.3, 5.3, -9.2 + i * 1.3, 0.2, 0.8, BRASS, 7) } q.add(new T.SphereGeometry(1.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 8.6, -5.8), BRASS, 50); orb(q, 0, 10.3, -5.8, 0.4, RED, 8)
  }, BX, 0, BZ)
  s.wall(BX, BZ, 4.6, 63, 4)
  signs.push({ text: 'FOOD FOR MOST MOUTHS', high: 3, ink: '#ffe9b8', at: [-R1 + 0.7, FIRST - 1.8, BZ], turn: Math.PI / 2 }, { text: 'SOUP', high: 2, ink: '#ffcf6b', at: [-R1 + 0.7, FIRST - 1.8, BZ + 32], turn: Math.PI / 2 }, { text: 'ALSO SOUP', high: 2, ink: '#ff8fa8', at: [-R1 + 0.7, FIRST - 1.8, BZ - 32], turn: Math.PI / 2 })
  s.lamp(BX + 1, 13, BZ, '#ffc98a', 62, 0.75)
  const cook = s.someone('The cook', 'stilt', '#8fd66a', '#fff3d6', BX - 5, BZ, 0, ['We have soup, and we have what the soup was before', 'A human? We have a picture of one somewhere. You are shorter. The clerks say you live on fries', 'No, you can not see the kitchen. The kitchen can see you', 'Tilda? No. But somebody in foil flew past that window once, and stared. We waved. They went home rather fast'], -Math.PI / 2)
  s.act(BX + 4.6, BZ - 6, 5, 'E: coffee, $4', buy(4, () => { sound.pour(); cook.talk = 2; s.hurry(60); say('It is black, and so far down that you see stars in it. You feel fast') }), 0)
  const soup = () => { sound.munch(); cook.talk = 2; deed({ do: 'learn', what: 'soup/layover' }) }
  const token = () => (story().lore[TOKEN] ?? 0) > 0
  const free = () => { const first = !story().lore['soup/layover']; soup(); say(first ? 'You put the round piece of metal on the counter. The cook looks at it for a long time, and says nothing. Then there is soup. It is the good one' : 'The cook only nods. That is what people had who came in on foot, and they never paid here') }
  const paid = buy(9, () => { soup(); say(pick(['It tastes like the day it is named after', 'Something in it says thank you', 'You will remember this soup for longer than you want to', 'It is really good. You decide not to ask'])) })
  s.act(BX + 4.6, BZ + 9, 5, () => (token() ? 'E: soup of the day, for a round piece of metal' : 'E: soup of the day, $9'), () => (token() ? free() : paid()), 0)
  // the staff table and the back door, which are nobody's business but the cook's
  const kept = late(s, around, dress)
  const menu = cook.lines
  s.turns.push(() => (cook.lines = kept.lines() ?? menu))
  s.act(BX + 3.6, BZ + 1.5, 5, 'E: talk to the cook', () => { cook.said = (cook.said + 1) % cook.lines.length; cook.talk = 2.4; sound.mumble(false); say(`The cook: “${cook.lines[cook.said]}”`) }, 0)
  yield

  // ---------- repairs ----------
  const [MX, MZ] = [64, -62]
  const FAR = W + 66
  east.put(workshop(FAR - W, BAY[1] - BAY[0], SPRING), W, 0, (BAY[0] + BAY[1]) / 2, -Math.PI / 2)
  s.wall(FAR, (BAY[0] + BAY[1]) / 2, 1.4, 66, SPRING); for (const z of BAY) s.wall((W + FAR) / 2, z, FAR - W, 1.4, SPRING)
  railing(east, [W - 0.4, BAY[0]], [W - 0.4, BAY[1]], FIRST); railing(east, [W - 0.4, BAY[0]], [W - 0.4, BAY[1]], SECOND)
  const patient = hull('boot', '#c9553c', '#2f8f8c')
  east.put(patient.body, W + 32, 9.4, -84, 0.7, 1.05); shine.put(patient.lamps, W + 32, 9.4, -84, 0.7, 1.05)
  const half = hull('saucer', '#e0a23c', '#2f8f8c')
  east.put(half.body, W + 45, 0.4, -58, 1); shine.put(half.lamps, W + 45, 0.4, -58, 1)
  s.wall(W + 32, -84, 24, 24, 34); s.wall(W + 45, -58, 20, 20, 11)
  floor.put(trolley, 60, 0, -51, 2.6); s.wall(60, -51, 7, 4, 5, 30)
  signs.push({ text: 'REPAIRS. WE HAVE SEEN WORSE', high: 2.8, ink: '#bfe8ff', at: [R1 - 0.7, FIRST - 1.8, -77], turn: -Math.PI / 2 }, { text: 'NOT OURS SINCE THIS MORNING', high: 2.4, ink: '#fff6d8', under: '#1f4a5c', at: [FAR - 1.6, 40, -77], turn: -Math.PI / 2 })
  s.lamp(W + 16, 30, -77, '#bfe0ff', 74, 0.8)
  const mechanic = s.someone('The mechanic', 'squid', '#ff8f5c', '#3c5a8a', MX, MZ, 0, LINES, Math.PI / 2 + 0.4)
  const talk = (text: string) => { mechanic.talk = 3; sound.mumble(false); tell(`The mechanic: “${text}”`) }
  s.act(MX, MZ, 9, () => (wants(story(), 'logbook') ? 'E: hand over the logbook' : 'E: talk to the mechanic'), () => {
    if (wants(story(), 'logbook')) { did('logbook'); return talk('The edge? They all want to see the edge. They set out that way, and they come in here from the other side, with a dent. Bad pilots') }
    if (wants(story(), 'mechanic')) { did('mechanic'); return talk('You fix things? Good. Gate 3. That cruise ship docked, and nobody ever got off. It has not paid for parking since. Go and have a look') }
    if (wants(story(), `land:${WEEKEND.site}`) || wants(story(), 'purser')) return talk('Gate 3, at the far end, the yellow one. The purser had a desk by the entrance. There may be something in it that helps')
    mechanic.said = (mechanic.said + 1) % LINES.length
    talk(LINES[mechanic.said])
  }, 0)
  yield

  // ---------- the gates ----------
  GATES.forEach((z, i) => {
    const open = i === 0
    const c = open ? GOLD : paint('#8a94a0')
    east.put((q, f) => {
      for (const [r, t, color] of [[7, 1.5, c], [8.4, 0.5, INK]] as const) q.add(new T.TorusGeometry(r, t, 8, 28).translate(0, 7, 0.4), color, 36)
      q.add(new T.CylinderGeometry(6.4, 6.4, 0.6, 28).rotateX(Math.PI / 2).translate(0, 7, 0.1), INK, 40)
      if (open) { for (let n = 0; n < 4; n++) q.add(new T.TorusGeometry(5.8 - n * 0.9, 0.3, 6, 24).translate(0, 7 - n * 0.3, 0.5 - n * 0.02), n % 2 ? GOLD : BRASS, 40); box(q, -5, 0, 0, 10, 0.3, 6, made('checker', GOLD, { size: 1, wear: 2 })) } else for (let n = 0; n < 6; n++) { const y = 1.4 + n * 1.9; const w = Math.sqrt(Math.max(0.1, 40 - (y + 0.9 - 7) ** 2)); box(q, -w, y, 0.4, w * 2, 1.7, 0.4, n % 2 ? STEEL : paint('#8c97a4')); f.line([-w, y + 0.8, 0.86], [w, y + 0.8, 0.86]) }
      for (const k of [-1, 1]) { can(q, k * 8.6, 0, 3, 0.9, 4, open ? GOLD : STEEL, 10); can(q, k * 8.6, 4, 3, 1.1, 0.4, INK, 10) }
    }, W - 0.8, 0, z, -Math.PI / 2)
    ;(open ? bright : shine).put((q) => { for (let n = 0; n < 16; n++) { const a = (n / 16) * Math.PI * 2; orb(q, Math.sin(a) * 7, 7 + Math.cos(a) * 7, 2, 0.4, open ? LAMP : paint('#7a3a3a'), 6) } if (open) q.add(new T.CylinderGeometry(2.2, 2.2, 0.2, 20).rotateX(Math.PI / 2).translate(0, 5.8, 0.6), WARM, 40) }, W - 0.8, 0, z, -Math.PI / 2)
    signs.push({ text: `GATE ${3 - i}`, high: 2.8, ink: open ? '#ffc24a' : '#c9d2da', at: [R1 - 0.7, FIRST - 1.8, z], turn: -Math.PI / 2 }, { text: `${3 - i}`, high: 5, ink: open ? '#ffc24a' : '#5c6670', at: [W - 2.6, 16.4, z + 6], turn: -Math.PI / 2 })
    if (open) s.act(W - 4, z, 7, () => (wants(story(), `land:${WEEKEND.site}`) ? 'E: go aboard. Nobody has come back to complain' : past(story(), 'weekend') || wants(story(), 'calm') || wants(story(), 'purser') || wants(story(), 'bell') ? 'E: aboard The Long Weekend' : 'Gate 3. Something behind it hums'), () => {
      if (!past(story(), 'layover') && !wants(story(), `land:${WEEKEND.site}`) && !wants(story(), 'purser')) return sound.tock(0.5), say('A sign says ASK THE MECHANIC. Somebody has added: PLEASE')
      go(WEEKEND, { kind: 'hatch' })
    }, 0)
    else s.act(W - 4, z, 6, `Gate ${3 - i}: shut`, () => (sound.clang(6), say(i === 1 ? 'DELAYED, it says. The date on it has six digits for the year' : 'Behind it, somebody else is trying the same thing')), 0)
  })
  yield

  // ---------- shops upstairs, and beds above them ----------
  const west1 = ['SHOWERS: WATER, SAND, OTHER', 'SOCKS FOR ANY FOOT', 'MAPS (OLD)', 'MONEY CHANGED. SLIGHTLY', 'BARBER. ALSO MOSS', 'CHAPEL, ALL FAITHS, ONE PEW', 'POST. IT WILL GET THERE']
  const east1 = ['MAPS (WRONG)', '', '', '', 'NAPS', 'GIFTS FROM HERE', 'DENTIST, BY THE TOOTH']
  for (const [k, names, pile] of [[-1, west1, west], [1, east1, east]] as const) names.forEach((title, i) => {
    const z = -33 - i * 22
    if (!title || z < N) return
    pile.put(shop(i + (k > 0 ? 9 : 0)), k * W, FIRST, z, -k * Math.PI / 2)
    shine.put((q) => sheet(q, -8, 1.4, 0.22, 16, 8.6, [WARM, paint('#ffc2a0'), paint('#bff0e0')][i % 3]), k * W, FIRST, z, -k * Math.PI / 2)
    signs.push({ text: title, high: 1.9, ink: ['#ffcf6b', '#ff8fa8', '#8df0d0'][i % 3], at: [k * (W - 1.7), FIRST + 12.3, z], turn: -k * Math.PI / 2, most: 16 })
  })
  for (const [k, pile] of [[-1, west], [1, east]] as const) for (let i = 0; i < 6; i++) { const z = -52 - i * 22; if (k > 0 && z > BAY[0] && z < BAY[1]) continue; const c = capsules(i * 3 + (k > 0 ? 1 : 0)); pile.put(c.body, k * W, SECOND, z, -k * Math.PI / 2); shine.put(c.lamps, k * W, SECOND, z, -k * Math.PI / 2) }
  signs.push({ text: 'BEDS BY THE HOUR. ASK WHOSE HOUR', high: 2.4, ink: '#8df0d0', at: [-R2 + 0.7, SECOND - 1.8, -88], turn: Math.PI / 2 }, { text: 'QUIET PLEASE. SOME OF US ARE HIBERNATING', high: 2.4, ink: '#ffcf6b', at: [R2 - 0.7, SECOND - 1.8, -88], turn: -Math.PI / 2 })
  s.act(-W + 4, -74, 6, 'E: lie down for an hour, $3', buy(3, () => { sound.tock(0.6); s.hurry(30); say(pick(['It was a short hour. They come in sizes', 'You wake up rested, and in a different capsule', 'Somebody in the next one snores in two voices. They harmonize'])) }), SECOND)
  yield

  // ---------- baggage and lockers, under the terrace ----------
  const lock = lockers()
  south.put(lock.body, -46, 0, -0.9, Math.PI); shine.put(lock.lamps, -46, 0, -0.9, Math.PI)
  signs.push({ text: 'LEFT LUGGAGE. SOME OF IT LEFT', high: 1.8, ink: '#ffe9b8', at: [-46, 12.9 - 1.2, -1.9], turn: Math.PI }, { text: 'BAGGAGE. TAKE ANY', high: 1.8, ink: '#ffe9b8', at: [36, 11.7, -1.9], turn: Math.PI })
  s.act(-46, -4, 8, 'E: try a locker', () => { sound.tock(0.8); say(pick(['It is locked. Something inside says “occupied”', 'It opens. Inside is a smaller locker', 'It has your name on it. The writing is yours. You have never been here', 'You hear the sea. Then a gull, and then somebody shushing it'])) }, 0)
  const belt: Corner[] = [[24, 0, -3], [24, 0, -16], [27, 0, -19], [45, 0, -19], [48, 0, -16], [48, 0, -3]]
  south.put((q, f) => {
    for (let i = 1; i < belt.length; i++) { const [a, b] = [belt[i - 1], belt[i]]; const [dx, dz] = [b[0] - a[0], b[2] - a[2]]; const l = Math.hypot(dx, dz); const [u, v] = [(-dz / l) * 2, (dx / l) * 2]; const p: Point[] = [[a[0] + u, a[2] + v], [b[0] + u, b[2] + v], [b[0] - u, b[2] - v], [a[0] - u, a[2] - v]]; q.prism(p, 0, 2, INK, STEEL); for (let n = 1; n < l / 2; n++) { const t = (n * 2) / l; f.line([a[0] + dx * t + u, 2.04, a[2] + dz * t + v], [a[0] + dx * t - u, 2.04, a[2] + dz * t - v]) } }
    for (const x of [24, 48]) { box(q, x - 3, 0, -2.4, 6, 7, 1.6, PETROL); for (let i = 0; i < 6; i++) sheet(q, x - 2.4 + i * 0.8, 2.1, -2.6, 0.7, 4, i % 2 ? INK : paint('#3a3646')) }
  })
  s.wall(36, -11, 28, 20, 3)
  s.act(36, -22, 7, 'E: take a bag', () => { sound.tock(0.4); say(pick(['It is heavier than it looks, and it pulls back', 'There is already somebody holding the other handle', 'It is not yours. It knows. You both let go', 'The label says: IF FOUND, RUN'])) }, 0)
  floor.put(cart(0), 58, 0, -24, 0.4); floor.put(cart(1), -60, 0, -26, -0.7); s.wall(58, -24, 5, 8, 5); s.wall(-60, -26, 5, 8, 5)
  yield

  // ---------- the middle ----------
  const BOB = { x: -27, z: -72 }
  const plant = s.put(new T.Group().add(new Pile().put(bob).build(new T.Group(), { dress })), BOB.x, BOB.z)
  floor.put((q) => { can(q, 0, 0, 0, 9, 2.2, STONE, 28, 8.6); can(q, 0, 2.2, 0, 7.6, 0.1, paint('#5f4336'), 24); can(q, 0, 0.6, 0, 9.1, 0.8, BRASS, 28); for (let i = 0; i < 5; i++) q.add(new T.DodecahedronGeometry(0.8 + (i % 3) * 0.4, 0).translate(Math.cos(i * 1.3) * 9.6, 0.5, Math.sin(i * 1.3) * 9.6), STONE, 20) }, BOB.x, 0, BOB.z)
  s.things.push({ o: plant, kind: 'fixture', x: BOB.x, z: BOB.z, r: 9.6 })
  s.turns.push((_, t) => { plant.rotation.y = Math.sin(t * 0.21) * 0.09; plant.rotation.z = Math.sin(t * 0.33) * 0.012 })
  s.act(BOB.x, BOB.z, 14, 'E: water the plant', () => { sound.pour(); say(pick(['It burps, forty feet up. That is new', 'A little sign says: PLEASE DO NOT WATER BOB', 'It leans over and drinks from your hand', 'Bob has had enough. Bob is waving'])) }, 0)
  signs.push({ text: 'PLEASE DO NOT WATER BOB', high: 1.1, ink: '#23202b', under: '#f1e4c8', hand: true, at: [BOB.x + 5.4, 3.6, BOB.z + 9.4], turn: 0.4 })

  const INFO = { x: 31, z: -90 }
  /** Turns every sign in here into words. */
  let plain = () => {}
  floor.put(info, INFO.x, 0, INFO.z)
  s.wall(INFO.x, INFO.z, 15, 15, 30, 45); s.wall(INFO.x, INFO.z, 15, 15, 30)
  const flights = [['EDGE OF EVERYTHING', 'DELAYED', '#ff8a6a'], ['OHIO', 'DELAYED', '#ff8a6a'], ['NEXT TUESDAY', 'BOARDING', '#8dfc9a'], ['THE LONG WEEKEND', 'ONGOING', '#ffcf6b'], ['HOME', 'ASK AGAIN', '#ffcf6b'], ['ELSEWHERE', 'FULL', '#ff8a6a']] as const
  for (let i = 0; i < 4; i++) {
    const turn = (i * Math.PI) / 2
    const at = (u: number, y: number): Corner => [INFO.x + Math.cos(turn) * u + Math.sin(turn) * 9.2, y, INFO.z - Math.sin(turn) * u + Math.cos(turn) * 9.2]
    signs.push({ text: 'DEPARTURES', high: 2.2, ink: '#fff6d8', at: at(0, 30.7), turn })
    flights.forEach(([to, how, ink], n) => { signs.push({ text: to, high: 1.5, ink: '#ffcf6b', at: at(-3.4, 28.3 - n * 1.75), turn, most: 9.6 }, { text: how, high: 1.5, ink, at: at(5.2, 28.3 - n * 1.75), turn, most: 6 }) })
  }
  signs.push({ text: 'INFORMATION', high: 1.8, ink: '#ffe9b8', at: [INFO.x, 13, INFO.z + 7.4] }, { text: 'BACK IN 5 MINUTES', high: 1.15, ink: '#23202b', under: '#f1e4c8', hand: true, at: [INFO.x, 6.6, INFO.z + 7.35] })
  yield
  // the other half of a slip, which has been behind the counter for a while
  const claims = [['tune:bell', 'E: ring the bell'], ['tune:dial', 'E: hold out the headset'], ['claim:slip', 'E: lay down the nine tracings'], ['claim:number', 'E: ask about the number'], ['claim:take', 'E: take what was held for you']]
  s.act(INFO.x + 5, INFO.z + 10, 6, () => claims.find(([on]) => wants(story(), on))?.[1] ?? 'E: ring for somebody', () => {
    const now = claims.find(([on]) => wants(story(), on))
    sound.tock(0.6)
    if (now?.[0] === 'tune:bell') sound.chime(true)
    // the first voice up here that one understands, from the middle of a sentence on
    if (now?.[0] === 'tune:dial') { for (const t of [0, 0.5, 0.9]) s.later(t, () => sound.mumble(false)); s.later(1.5, () => sound.chime(true)); plain(); speak(HARK, [`${veiled(TUNING.odd)} ${TUNING.clear}`, ...TUNING.then.slice(0, BUILT.concern ? 2 : 1)]) }
    if (now) did(now[0])
    else say(kept.info() ?? (past(story(), 'claim') ? 'Nobody is behind it. Ferren is standing next to it, and would rather that you asked there' : 'Nobody. But you hear somebody down there hold their breath'))
  })
  yield
  chairs(s, around, dress, INFO)
  yield
  // the line in front of it. The first one in it has been there the longest
  const LINE: Point[] = Array.from({ length: 21 }, (_, i): Point => { const [row, k] = [Math.floor(i / 7), i % 7]; return [row % 2 ? 40 - k * 3.6 : 18.4 + k * 3.6, -76.4 + row * 7] })
  LINE.reverse()
  floor.put((q) => {
    for (let r = 0; r <= 3; r++) for (let i = 0; i <= 5; i++) { const [x, z] = [15 + i * 5.8, -80 + r * 7]; if (r === 0 && i > 1 && i < 4) continue; can(q, x, 0, z, 0.8, 0.2, BRASS, 10); bar(q, [x, 0, z], [x, 3.2, z], 0.3, BRASS); orb(q, x, 3.4, z, 0.32, BRASS, 7); if (i < 5 && !(r === 0 && i > 0 && i < 4) && !(r === 1 && i === 0) && !(r === 2 && i === 4) && !(r === 3 && i === 0)) for (let n = 0; n < 5; n++) { const sag = (u: number): Corner => [x + u * 5.8, 3 - Math.sin(u * Math.PI) * 0.8, z]; bar(q, sag(n / 5), sag((n + 1) / 5), 0.26, RED) } }
  })
  floor.put((q) => { // number one has turned to stone in the meantime
    const moss = paint('#6f8a55'); can(q, 0, 0, 0, 1.7, 0.5, STONE, 10); q.add(new T.CylinderGeometry(0.9, 1.3, 3.4, 9).translate(0, 2.1, 0), STONE, 40); q.add(new T.SphereGeometry(1.15, 10, 8).scale(1, 1.1, 1).translate(0, 4.9, 0), STONE, 50); for (const k of [-1, 1]) { bar(q, [k * 1, 3.4, 0], [k * 1.3, 2, 1], 0.5, STONE); orb(q, k * 0.45, 5.1, 0.95, 0.26, paint('#6f665c'), 7) } q.add(new T.SphereGeometry(1.2, 9, 5, 0, Math.PI * 2, 0, 1.1).translate(0, 5.1, 0), moss, 40); q.add(new T.SphereGeometry(1, 8, 5).scale(1.4, 0.3, 1.2).translate(-0.6, 0.5, 0.7), moss, 40); box(q, 0.9, 2.2, 1, 0.9, 0.06, 0.6, CREAM)
  }, INFO.x, 0, INFO.z + 10.4, Math.PI)
  s.wall(INFO.x, INFO.z + 10.4, 2.6, 2.6, 6)
  s.act(INFO.x - 14, -58, 7, 'E: join the line', () => { sound.tock(0.3); say(pick(['You are number four hundred and six. They are serving number one', 'Somebody in front of you turns around. “Is it still the same war?”', 'It moves! No. Somebody only sat down', 'The one in front has turned to stone. Nobody wants to be the one to ask if they are still in line'])) }, 0)
  yield

  // vending, by the stairs
  floor.put(surprise, -W + 3.4, 0, -33, Math.PI / 2); s.wall(-W + 3.4, -33, 3.6, 5.4, 9)
  s.act(-W + 7, -33, 5, 'E: a surprise, $2', buy(2, () => { sound.coin(); s.later(0.5, () => sound.tock(1)); say(pick(['A pebble. The label says: FROM YOUR DRIVEWAY', 'A second surprise. It is for somebody else', 'Gum. It chews back', 'A postcard of the Layover, already written, from you', 'Your two dollars'])) }), 0)

  // the clock. Everybody finds their own time on it
  const CLOCK = { y: 66, z: -92 }
  roof.put((q) => { can(q, 0, TOP - 4, 0, 1.6, 4, BRASS, 12); bar(q, [0, CLOCK.y + 9, 0], [0, TOP - 3, 0], 0.7, BRASS); for (const k of [-1, 1]) bar(q, [k * 7, CLOCK.y + 8, 0], [k * 30, 92.6, 0], 0.3, INK) }, 0, 0, CLOCK.z)
  for (const turn of [0, Math.PI]) { roof.put(dial, 0, CLOCK.y, CLOCK.z, turn); bright.put((q) => q.add(new T.CylinderGeometry(9, 9, 0.2, 40).rotateX(Math.PI / 2).translate(0, 0, 1.2), WHITE, 40), 0, CLOCK.y, CLOCK.z, turn) }
  const hands = HANDS.map((draw, i) => [0, Math.PI].map((turn) => { const o = new Pile().put(draw).build(s.root); o.position.set(0, CLOCK.y, CLOCK.z + (turn ? -1 : 1) * (1.5 + i * 0.12)); o.rotation.y = turn; return o }))
  s.turns.push((_, t) => hands.forEach((both, i) => both.forEach((o) => (o.rotation.z = [-t * 0.1, t * 0.023 + 2, -Math.floor(t) * 0.1047, Math.sin(t * 0.7) * 0.9 + 0.4, -t * 0.006 + 4][i]))))
  for (const k of [-1, 1]) for (const z of [-46, -134]) { roof.put(lamp.body, k * 31, 47, z); bright.put(lamp.lamps, k * 31, 47, z) }
  yield

  // ---------- outside ----------
  const fleet: [Kind, string, string, x: number, z: number, y: number, turn: number, size: number][] = [
    ['hauler', '#d5402f', '#e0a23c', -96, -262, -18, 1.1, 2], ['shell', '#e8b08a', '#c9705a', -52, -330, -20, 0.5, 2.6], ['rocket', '#d5402f', '#2f8f8c', -128, -390, -20, 0, 2.6], ['whale', '#5a86b0', '#cfe0e6', 14, -300, -16, 0.95, 2.1],
    ['galleon', '#d9704a', '#e0a23c', -16, -430, -22, -0.8, 2.4], ['cottage', '#e9c37a', '#a8483a', 62, -250, -20, 0.5, 2], ['hoop', '#2f8f8c', '#e0a23c', 96, -420, -22, 0.5, 3], ['saucer', '#7a6ac0', '#ffc24a', -26, -238, -13, 0.4, 1.8], ['trailer', '#2f8f8c', '#d5402f', 118, -262, -14, -0.6, 2.2], ['crystal', '#8fd8d0', '#d8fff4', -186, -330, -20, 0, 3.4], ['boot', '#8a5a3c', '#ffc24a', 46, -372, -22, -2.6, 2.2],
  ]
  for (const [kind, c, d, x, z, y, turn, size] of fleet) { const h = hull(kind, c, d); out.put(h.body, x, y, z, turn, size); dim.put(h.lamps, x, y, z, turn, size) }
  yield
  // piers, that somebody lengthened whenever somebody larger came
  out.put((q) => {
    const deck = made('plates', '#6f7f8c', { size: 5, wear: 2 })
    for (const [x0, z0, x1, z1] of [[-70, -186, -70, -430], [36, -186, 36, -440], [-150, -300, -70, -300], [-70, -360, 4, -360], [36, -270, 110, -270], [36, -396, 120, -396], [-160, -396, -70, -396], [-206, -330, -150, -300]]) {
      const l = Math.hypot(x1 - x0, z1 - z0); const [u, v] = [(-(z1 - z0) / l) * 7, ((x1 - x0) / l) * 7]
      q.prism([[x0 + u, z0 + v], [x1 + u, z1 + v], [x1 - u, z1 - v], [x0 - u, z0 - v]], -25, -21, deck, PETROL)
      for (let i = 0; i < l / 22; i++) { const t = (i * 22) / l; for (const k of [-1, 1]) bar(q, [x0 + (x1 - x0) * t + u * k * 0.9, -21, z0 + (z1 - z0) * t + v * k * 0.9], [x0 + (x1 - x0) * t + u * k * 0.9, -14, z0 + (z1 - z0) * t + v * k * 0.9], 0.8, CREAM) }
    }
    // what one stands in, from outside: it goes around, and it is dented
    for (const k of [-1, 1]) q.add(new T.TorusGeometry(150, 26, 12, 20, 1.1).rotateX(Math.PI / 2).rotateY(k > 0 ? -0.55 : Math.PI - 0.55).translate(k * 0 + k * 74, -30, -96), made('plates', CREAM, { size: 8, wear: 2 }), 30)
  })
  dim.put((q) => { for (const [x0, z0, x1, z1] of [[-70, -186, -70, -430], [36, -186, 36, -440], [-150, -300, -70, -300], [-70, -360, 4, -360], [36, -270, 110, -270], [36, -396, 120, -396], [-160, -396, -70, -396]]) { const l = Math.hypot(x1 - x0, z1 - z0); for (let i = 0; i < l / 22; i++) { const t = (i * 22) / l; for (const k of [-1, 1]) orb(q, x0 + (x1 - x0) * t - ((z1 - z0) / l) * 6.3 * k, -13, z0 + (z1 - z0) * t + ((x1 - x0) / l) * 6.3 * k, 1.3, i % 5 ? LAMP : PINK, 6) } } })
  yield
  // a cruise ship that never checked out, and the tube to it
  const ship = liner()
  const LIE = { x: 168, y: 34, z: -330, turn: -0.5 }
  const tow = new T.Group()
  new Pile().put(ship.body).build(tow, { shadow: false, dress }); new Pile().put(ship.lamps).build(tow, { lit: true })
  yield
  letter(tow, [{ text: 'THE LONG WEEKEND', high: 9, ink: '#1f4a5c', at: [-62, 6.4, 17.8] }])
  tow.position.set(LIE.x, LIE.y, LIE.z); tow.rotation.set(0, LIE.turn, 0.05)
  s.root.add(tow)
  s.turns.push((_, t) => { tow.rotation.z = 0.05 + Math.sin(t * 0.13) * 0.018; tow.position.y = LIE.y + Math.sin(t * 0.21) * 1.6 })
  out.put((q) => { const p: Corner[] = [[W, 7, GATES[0]], [98, 7, -176], [112, 12, -214], [118, 20, -262]]; for (let i = 1; i < p.length; i++) { bar(q, p[i - 1], p[i], 12, made('corrugated', BRASS, { size: 5, wear: 2 })); orb(q, ...p[i], 7, BRASS, 12) } })
  yield

  // everybody else: lanes past the window, over the roof and around the back
  const flying = troupe(s.root, 90, { lit: true, near: [200, 900] })
  const colors = ['#d5402f', '#2f8f8c', '#e0a23c', '#f1e4c8', '#7a6ac0', '#5aa0c8']
  const lanes = [
    { way: loop([[-420, 40, -520], [0, 70, -480], [420, 110, -560], [700, 160, -900], [0, 190, -1300], [-700, 120, -900]]), many: 26, pace: 34, size: 1.7 },
    { way: loop([[360, 20, -380], [40, 34, -520], [-380, 90, -640], [-600, 150, -1000], [200, 60, -1100]]), many: 20, pace: 27, size: 1.5 },
    { way: loop([[-30, 150, 260], [-14, 138, 0], [10, 134, -220], [120, 90, -520], [500, 60, -700], [700, 200, 0]]), many: 14, pace: 46, size: 1.3 },
    { way: loop([[-260, -4, -210], [-20, 8, -206], [150, 2, -220], [330, -20, -420], [-60, -34, -520], [-330, -10, -420]]), many: 9, pace: 17, size: 0.9 },
  ]
  const movers = lanes.flatMap((l, k) => Array.from({ length: l.many }, (_, i) => ({ l, at: (i / l.many) * l.way.long + ((i * 37) % 11) * 3, up: ((i * 7) % 5) * 3 - 6, i: flying.add(posed(passing(i + k, colors[(i * 5 + k) % 6]))) })))
  s.turns.push((dt) => { for (const m of movers) { m.at += dt * m.l.pace; const p = m.l.way.at(m.at); flying.set(m.i, p.x, p.y + m.up, p.z, p.yaw + Math.PI, m.l.size, 0, -p.pitch) } flying.moved() })
  yield
  flying.build()
  yield

  // ---------- everybody ----------
  const live = troupe(s.root, 330, { dress: vivid(0.22) })
  const first = s.turns.length
  const all = crowd(s, live, { seed: 41, many: 30, keeps: gate.keeps })
  s.turns.push(...s.turns.splice(first).map(kept.held))
  LINE.forEach(([x, z], i) => { if (i !== 7 && i !== 8 && i !== 9) all.stand(x, 0, z, (Math.floor((20 - i) / 7) % 2 ? 1 : -1) * Math.PI / 2, 3.6 + ((i * 7) % 5) * 0.8) })
  for (let i = 0; i < 14; i++) if (i % 4 !== 2 && Math.abs(-28 + i * 4.3 + 6) > 3 && Math.abs(-28 + i * 4.3 - 9) > 3 && Math.abs(-28 + i * 4.3 - 1.5) > 3) all.stand(BX + 5, 2.6, BZ - 28 + i * 4.3, Math.PI / 2, 4.4)
  for (let i = 0; i < 15; i++) if (i !== 7) all.stand(-66 + i * 9.4 + (i % 3), FIRST, N + 3.4 + (i % 2) * 2.4, i % 5 === 4 ? Math.PI : 0)
  for (let i = 0; i < 9; i++) for (const k of [-1, 1]) if ((i + k) % 3) all.stand(k * (R1 + 2), FIRST, -20 - i * 15.4, k * Math.PI / 2)
  for (const [x, z, f] of [[-20, -168, 0], [18, -167, 0], [22, -168.4, 0.2], [-8, -50, 1.1], [-11, -52, -1.9], [58, -128, -1.4], [60, -133, -1.8], [70, -116, -1.6], [-58, -146, 0.5], [-62, -149, -2.4], [-34, -10, 2], [33, -23, 0], [41, -23, 0.2], [51, -11, 1.5], [-20, -84, 1.4]]) all.stand(x, 0, z, f)
  for (const [x, z, f] of [[-24, 5, 0], [22, 5, 0.3], [27, 6, -0.4], [-50, 20, -1.6], [46, 26, 2]]) all.stand(x, TERRACE, z, f, 5.4)
  all.walk([[12, 0, -36], [12, 0, -146], [40, 0, -150], [58, 0, -140], [58, 0, -114], [57, 0, -36]], 15)
  all.walk([[-12, 0, -36], [-14, 0, -120], [-10, 0, -152], [-46, 0, -152], [-47, 0, -100], [-46, 0, -36]], 14)
  all.walk([[-66, FIRST, -24], [-66, FIRST, -164], [66, FIRST, -165], [66, FIRST, -24], [70, FIRST, -24], [70, FIRST, -169], [-70, FIRST, -169], [-70, FIRST, -24]], 22)
  all.walk([[-60, TERRACE, 16], [60, TERRACE, 16], [60, TERRACE, 30], [-60, TERRACE, 30]], 9)
  yield
  // up and down the middle, for as long as it lasts
  all.walk([[-10, TERRACE, 4], [-10, TERRACE, -0.4], [-10, 0, -28], [-9, 0, -34], [-13, 0, -34], [-13, 0, -28], [-13, TERRACE, -0.4], [-13, TERRACE, 4]], 5)
  const bags = belt.map((p): Corner => [p[0], 2, p[2]])
  const round = [...bags, [48, 2, 2], [24, 2, 2]] as Corner[]
  const belted = Array.from({ length: 13 }, (_, i) => live.add(posed(bag(i))))
  const ends = round.map((_, i) => round.slice(0, i + 1).reduce((n, p, j) => n + (j ? Math.hypot(p[0] - round[j - 1][0], p[2] - round[j - 1][2]) : 0), 0))
  const whole = ends[ends.length - 1] + 24
  s.turns.push((_, t) => belted.forEach((n, i) => { const at = (t * 2.4 + (i * whole) / 13) % whole; const k = ends.findIndex((e) => e > at); if (k < 0) return live.set(n, 0, -40, 0); const u = (at - ends[k - 1]) / (ends[k] - ends[k - 1]); const [a, b] = [round[k - 1], round[k]]; live.set(n, a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u > -0.6 ? -40 : 2, a[2] + (b[2] - a[2]) * u, i * 1.3) }))

  s.someone('A family on holiday', 'blob', '#ff7ab5', '#fff', -9, -60, 5, ['We came to see the blue one. Is it always this wet', 'Are you from there? Could you say something in Human', 'The little one wants to take a moon home. We said no'])
  s.someone('Somebody in a hurry', 'stilt', '#7cc8ff', '#5a46a0', 14, -112, 14, ['No time', 'My ship left in 1911. I can still make it', 'Is this the line? What is it for'])
  s.someone('A trucker', 'bowl', '#ffb84a', '#3c5a8a', BX + 10, BZ + 24, 3, ['Eleven light years of mattresses. Do not ask me who sleeps that much', 'You drive that thing? With the trash can? Respect', 'Out past the last star it gets foggy, and then you see your own tail lights'])
  s.someone('A clerk on vacation', 'hood', '#d8c2a0', '#4f7a5a', 12, -46, 5, ['I work at a bureau. On your planet. You have not seen me', 'We tell everybody that it is for tourists. It is. Nobody has ever asked which', 'In here I can take off the nose'])
  yield

  // two who are too large for any of this. One is in the line, and has staff to stand in it for him
  const deputy = giant('deputy', { seed: 1 })
  const [px, pz] = LINE[8]
  deputy.root.position.set(px, 0, pz); deputy.root.rotation.y = -Math.PI / 2
  s.root.add(deputy.root); s.pushes.push(deputy.push)
  let said = 0
  let talks = 0
  s.act(px, pz + 7, 6, `E: talk to ${deputy.name}`, () => { talks = 3; const l = [...deputy.says, 'I am next. After this one, and that one, and those']; say(`${deputy.name}: “${l[said++ % l.length]}”`) }, 0)
  yield
  // and one does the lamps. There are two hundred of them, and by the time the last one is done, the first one is out
  const lamps = giant('bulbs', { seed: 1 })
  const beat = { z: -128, to: 1, wait: 3 }
  lamps.root.position.set(0, 0, beat.z)
  s.root.add(lamps.root); s.pushes.push(lamps.push)
  s.turns.push(kept.held((dt) => {
    talks = Math.max(0, talks - dt)
    deputy.tick(dt, 0, talks > 0)
    const facing = beat.to > 0 ? Math.PI : 0
    const off = Math.atan2(Math.sin(facing - lamps.root.rotation.y), Math.cos(facing - lamps.root.rotation.y))
    let speed = 0
    if ((beat.wait -= dt) <= 0) {
      if (Math.abs(off) > 0.02) lamps.root.rotation.y += Math.sign(off) * Math.min(Math.abs(off), dt * 0.3)
      else { speed = 2.6; beat.z += beat.to * speed * dt; if (Math.abs(beat.z + 100) > 42) { beat.z = -100 + Math.sign(beat.z + 100) * 42; beat.to *= -1; beat.wait = 9 } else if (Math.floor(beat.z / 22) !== Math.floor((beat.z - beat.to * speed * dt) / 22)) beat.wait = 6 }
    }
    lamps.root.position.z = beat.z
    lamps.tick(dt, speed, false)
  }))
  s.hints.push(() => (Math.hypot(s.me.x - lamps.root.position.x, s.me.z - lamps.root.position.z) < 14 ? heard(`“${lamps.says[0]}”`) : null))
  atDistance(s, live, 70)
  yield* live.ready()
  live.build()

  s.root.add(new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(panes), 3)), clear))
  yield
  for (const p of [floor, west, east, north, south]) p.build(s.root, { dress, near: [60, 200], far: [260, 900], shadow: p === floor })
  yield
  roof.build(s.root, { dress, near: [80, 220], far: [260, 900], shadow: false })
  yield
  out.build(s.root, { dress, shadow: false, far: [500, 1800] })
  yield
  for (const p of [shine, bright, dim]) p.build(s.root, { lit: true, near: [60, 160], far: [60, 200], strength: 0.5 })
  plain = signed(s.root, signs, [INFO.x, 8, INFO.z], s.turns)
}
