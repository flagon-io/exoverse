/**
 * Zorbo Plaza, the mall of all universes. It is a round one: three galleries over the ground floor, each a step further back than the one
 * below it, so that from the gate one sees all of it at once. In the middle something green falls into a basin, and over that hangs a planet.
 *
 *   a: how far around it one is, in radians, 0 at the gate (+z) and up to the right (+x). k: which floor, with 0 on the ground.
 */
import * as T from 'three'
import { rect, turned } from '@/rules/home/house'
import type { Shape } from '@/scene/people/aliens'
import { made } from '@/engine/paint/finishes'
import type { How } from '@/game/portal'
import { BLUE } from '@/rules/things/fluids'
import type { Emblem } from '@/scene/kit/emblems'
import { earn } from '@/state/purse'
import type { Corner } from '@/engine/paint/solid'
import { bar, ring } from '@/scene/space/surface'
import { buy, type Maker, pick } from '@/game/places/towns'
import type { Bound } from '@/game/voyage'
import { can, orb } from '@/scene/kit/exoparts'
import { atDistance, box, crowd, type Draw, letter, loop, paint, Pile, poly, posed, say, sheet, type Sign, troupe, vivid } from '@/scene/kit/kit'
import { large } from '@/scene/kit/large'
import { edges } from './plazaedge'
import { BRIGHT, EMBLEMS, folly, inside, RIDES, unit } from './plazaparts'

const C = -112
/** Of each floor: how high it is, where its rail is, and where its shops begin. */
const FLOORS = [{ y: 0, rail: 0, wall: 100 }, { y: 19, rail: 92, wall: 112 }, { y: 38, rail: 104, wall: 124 }, { y: 57, rail: 116, wall: 136 }]
const [TOP, BACK, GATE, DISC] = [76, 152, 0.46, 24]
const rad = (deg: number) => (deg * Math.PI) / 180
const on = (r: number, a: number, y = 0): Corner => [Math.sin(a) * r, y, C + Math.cos(a) * r]
/** Whoever stands at a, and looks to the middle: how they are turned, when their front is +z. */
const inward = (a: number) => a + Math.PI
const deg = (turn: number) => (-turn * 180) / Math.PI
/** The moving stairs. The first two go to the middle and out, and the others along the rail. from, to: the angles, as on the left. */
const STAIRS = [{ k: 0, r: 0, from: 52, to: 52 }, { k: 1, r: 97, from: 102, to: 125 }, { k: 2, r: 109, from: 64, to: 44 }]
const NAMES = ['HATS FOR ANYBODY', 'SECOND OPINIONS', 'GRAVITY, BY THE POUND', 'JUST DOORS', 'THE QUIET ELEVEN', 'TEETH & KEYS', 'WARM ROCKS', 'UNDERWATER WEAR', 'SMALL PLANETS', 'BIG SPOONS', 'OTHER PEOPLE’S MAIL', 'SHOES (3 AND UP)', 'NEARLY BREAD', 'LOUD PLANTS', 'YESTERDAY’S SOUP', 'EGGS, UNIDENTIFIED', 'A SHOP', 'THE SHOP NEXT DOOR', 'SCARVES FOR NECKS', 'NECKS', 'MOSTLY LAMPS', 'BEDS FOR STANDING UP', 'SLIME, IMPORTED', 'SLIME, DOMESTIC', 'PRE-OWNED WEATHER', 'GLOVES (6)', 'RETURNS', 'NO RETURNS', 'CLOCKS THAT AGREE', 'THE LAST RECORD SHOP', 'PET THE FABRIC', 'FABRIC FOR PETS', 'ANTENNA & SONS', 'HOLES', 'THINGS IN JARS', 'JARS', 'FORMAL TENTACLES', 'TINY PIANOS', 'MILK OF WHAT', 'WALLPAPER THAT KNOWS', 'SPARE MOONS', 'CLOUDS TO GO', 'PERFUME & FUEL', 'MIRRORS (HONEST)', 'BELTS FOR PLANETS', 'NIGHTMARES, REPAIRED', 'BUTTONS TO PRESS', 'THE CHEESE UNIVERSE', 'GIFTS FOR ENEMIES', 'TOWELS', 'SOFT KNIVES', 'CANDLES, AWAKE', 'ZORBO’S', 'NOT ZORBO’S', 'OTHER ZORBO’S', 'SOUVENIRS OF HERE', 'OPTICIAN (1 TO 90)', 'UMBRELLAS FOR ACID', 'A VERY LONG SOFA', 'SNACKS THAT RUN']
const OTHERS = ['The other you never moved away. They have a very good lawn', 'The other you said yes that time. It went fine, mostly', 'The other you is a dentist, and hums', 'The other you is asking the same machine about you', 'The other you has a boat. The boat has a hole', 'The other you learned the accordion. The neighbors moved', 'The other you is in line for this machine, eleven universes down', 'The other you is asleep. They left the oven on. Too late to say anything']
const [LILAC, PALE, DEEP, INK, GOO, GOO2, PINK, CYAN, GOLD, WHITE, STEEL] = ['#b9a6e0', '#efe4f8', '#6a55ac', '#2a2050', '#7dff6a', '#4fd860', '#ff6fb4', '#3fd6e0', '#ffc93a', '#fff6ff', '#9d97c0'].map(paint)

export const plaza: Maker = function* (s, around) {
  const { go, home, sound } = around
  const signs: Sign[] = []
  const [ground, east, west, back, court, far, shine] = Array.from({ length: 7 }, () => new Pile())
  const side = (a: number) => { const t = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(t) > 2.1 ? back : t > 0 ? east : west }
  const live = troupe(s.root, 520, { dress: vivid(0.36) })
  const glad = troupe(s.root, 60, { lit: true })
  yield

  // ---------- the ground ----------
  ground.put((q, f) => {
    const y = () => 0.12
    q.flat(ring(72, 640).map(([x, z]) => [x, z + C] as [number, number]), () => 0.04, paint('#5a4a92'))
    q.flat(ring(72, 154).map(([x, z]) => [x, z + C] as [number, number]), y, made('ashlar', '#cbbfe6', { size: 2.5 }))
    // a star on the floor, and the rings that go around it
    for (const [r, c] of [[72, PALE], [68, LILAC], [66, paint('#ddd2f2')]] as const) q.flat(ring(72, r).map(([x, z]) => [x, z + C] as [number, number]), () => 0.14 + (72 - r) * 0.004, c)
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; const [p, l, r, m] = [on(64, a, 0.19), on(33, a - 0.2, 0.19), on(33, a + 0.2, 0.19), on(22, a, 0.19)]; q.triangles([m, l, p], paint(BRIGHT[i % 6])); q.triangles([m, p, r], paint(BRIGHT[i % 6]).lerp(INK, 0.25)); q.line(m, l, p, r, m) }
    for (const r of [66, 72, 99]) q.line(...Array.from({ length: 73 }, (_, i) => on(r, (i / 72) * 6.283, 0.2)))
    for (let i = 0; i < 48; i++) if (i % 4) f.line(on(72, (i / 48) * 6.283, 0.2), on(99, (i / 48) * 6.283, 0.2))
    // the way in, from where everybody parked
    q.flat([[-15, 210], [15, 210], [15, -12], [-15, -12]], () => 0.2, made('ashlar', '#efe4f8', { size: 2.5 })); for (const x of [-15, 15]) q.line([x, 0.24, 210], [x, 0.24, -12])
    for (let z = 190; z > -10; z -= 16) poly(q, [[-4, 0.24, z], [0, 0.24, z - 5], [4, 0.24, z], [4, 0.24, z - 3], [0, 0.24, z - 8], [-4, 0.24, z - 3]], paint(BRIGHT[Math.round(Math.abs(z) / 16) % 6]), false)
    for (const k of [-1, 1]) for (const z of [62, 104, 146]) for (let i = 0; i <= 7; i++) q.flat(rect(k * (28 + i * 20) - 0.4, z - 12, 0.8, 24), () => 0.16, GOLD)
  })
  yield

  // ---------- the galleries ----------
  const SHOPS = 22
  const span = (Math.PI * 2 - GATE * 2) / SHOPS
  const mid = (i: number) => GATE + (i + 0.5) * span
  const hall = (x: number, z: number, more = 0) => x > 92 && Math.abs(z - C) < 30 + more // the arcade, which goes all the way back
  let n = 0
  const acts: [k: number, i: number, title: string, hint: string, cost: number, what: () => void][] = [
    [1, 3, 'GRAVITY, BY THE POUND', 'E: buy half a pound less of it, $6', 6, () => { say('You feel lighter, and so does your wallet'); s.hurry(16) }],
    [1, 18, 'SECOND OPINIONS', 'E: get one, $2', 2, () => say(pick(['“No,” says somebody behind a curtain', '“I would have gone left”', '“It suits you. The first one was lying”', '“Yes, but not on a Tuesday”']))],
    [1, 10, 'SNACKS THAT RUN', 'E: buy one, and hold on to it, $3', 3, () => { sound.munch(); say(pick(['You catch it by the wrapper. It is caramel', 'It gets away. You are out of breath, and it waves', 'Two bites. The second one is yours'])) }],
    [2, 5, 'SPARE MOONS', 'E: ask how much a moon is', 0, () => say(pick(['“Do you have a planet? People always forget the planet”', '“That one is only for the window. It pulls a little, mind your tea”', 'More than you have. They let you hold a small one for a moment']))],
    [2, 16, 'HOLES', 'E: look into one, $1', 1, () => say(pick(['It goes down to a room where somebody is looking up', 'It is a very good hole. You can hear the sea', 'You drop the dollar. You never hear it land']))],
    [3, 7, 'MIRRORS (HONEST)', 'E: look into one', 0, () => say(pick(['It says you should call your mother', 'You look like somebody who takes the stairs. The moving ones', 'There is something in your teeth. It has been there since the first planet']))],
    [3, 14, 'BUTTONS TO PRESS', 'E: press one, $1', 1, () => { sound.beep(Math.random() < 0.5); say(pick(['Somewhere far off, a light goes on', 'A door that you can’t see opens, and closes again', 'It was the wrong one, says everybody', 'Nothing. But it was a good button'])) }],
  ]
  for (let k = 0; k < 4; k++) {
    const { y, wall } = FLOORS[k]
    for (let i = 0; i < SHOPS; i++) {
      const a = mid(i)
      const w = 2 * wall * Math.tan(span / 2) - 0.1
      const [x, , z] = on(wall, a)
      if (k === 0 && hall(x, z, 6)) continue
      if (k === 3 && Math.abs(i - 10.5) < 1) continue
      const own = acts.find((o) => o[0] === k && o[1] === i)
      const seed = k * 31 + i * 7 + 3
      const color = BRIGHT[(i * 3 + k * 5) % 8]
      const o = { w, seed, color, other: BRIGHT[(i * 3 + k * 5 + 3 + (i % 3)) % 8], goods: (i * 5 + k * 3) % 8 }
      const turn = inward(a)
      side(a).put(unit(o), x, y, z, turn)
      const local = (u: number, v: number): [number, number] => [x + u * Math.cos(turn) + v * Math.sin(turn), z - u * Math.sin(turn) + v * Math.cos(turn)]
      const [gx, gz] = local(-2.5, 0)
      side(a).put(inside(o), gx, y, gz, turn)
      const [sx, sz] = local(0, 1.75)
      signs.push({ text: own?.[2] ?? NAMES[n++ % NAMES.length], high: 2.5, ink: '#fff6ff', at: [sx, y + 13.4, sz], turn, most: w - 4 })
      if (k && i % 2 === k % 2) { const [ex, ez] = local(0, 4.4); if (k === 3 || i % 4 === k - 1) side(a).put((q) => { EMBLEMS[(i + k * 4) % 12](q, paint(o.other)); bar(q, [0, 0, -1], [0, 0, -4.4], 0.5, STEEL) }, ex, y + (k === 3 ? 20.4 : 14.5), ez, turn, k === 3 ? 1.5 : 0.8) }
      if (own) { const [ax, az] = local(0, 6); s.act(ax, az, 7, own[3], own[4] ? buy(own[4], () => { sound.chime(true); own[5]() }) : own[5], y) }
    }
    if (!k) continue
    // the floor of it, the band along its edge, and the rail
    const { rail } = FLOORS[k]
    const steps = 56
    const at = (i: number) => GATE + (i / steps) * (Math.PI * 2 - GATE * 2)
    const band = [PINK, CYAN, GOLD][k - 1]
    for (let i = 0; i < steps; i++) {
      const [a, b] = [at(i), at(i + 1)]
      side((a + b) / 2).put((q, f) => {
        const [p, r, u, v] = [on(rail, a, y), on(rail, b, y), on(wall + 5, b, y), on(wall + 5, a, y)]
        q.triangles([p, r, u, p, u, v], i % 2 ? paint('#d6c9ec') : paint('#cbbde6'))
        // a runner in front of the shops, joints, and on the underside a lamp for whoever is below
        const [c0, c1, c2, c3] = [on(wall - 4.6, a, y + 0.06), on(wall - 4.6, b, y + 0.06), on(wall - 1.4, b, y + 0.06), on(wall - 1.4, a, y + 0.06)]
        q.triangles([c0, c1, c2, c0, c2, c3], i % 2 ? band : band.clone().lerp(WHITE, 0.35)); f.line(c0, c1); f.line(c3, c2); f.line(on(rail, a, y + 0.03), on(wall - 4.6, a, y + 0.03)); f.line(on(rail + 6, a, y + 0.03), on(rail + 6, b, y + 0.03))
        const low = (c: Corner, by = 2.2): Corner => [c[0], c[1] - by, c[2]]
        q.triangles([low(p), low(r), low(u), low(p), low(u), low(v)], LILAC)
        poly(q, [p, r, low(r, 2.6), low(p, 2.6)], WHITE, false); q.line(p, r); q.line(low(p, 2.6), low(r, 2.6))
        if (opened(k, (a + b) / 2, 0.02)) return
        const up = (c: Corner, by: number): Corner => [c[0], c[1] + by, c[2]]
        poly(q, [up(p, 0.5), up(r, 0.5), up(r, 3), up(p, 3)], i % 4 === 0 ? band : paint('#bfeaf2'), false); bar(q, up(p, 3.4), up(r, 3.4), 0.5, WHITE); bar(q, p, up(p, 3.4), 0.36, STEEL); f.line(up(p, 0.5), up(r, 0.5))
        if (i % 7 === 3) for (let m = 0; m < 5; m++) { const c = on(rail - 0.6, a + (b - a) * (m / 5 + 0.1), y - 0.4 - (m % 3)); q.add(new T.IcosahedronGeometry(1.1 + (m % 2) * 0.5, 0).translate(...c), m % 2 ? GOO2 : paint('#7ac86a'), 30) }
      })
      if (i % 2) shine.put((q) => { const [x, , z] = on(rail + 5, (a + b) / 2); q.flat(ring(12, 1.3).map(([u, v]) => [x + u, z + v] as [number, number]), () => y - 2.26, paint('#fff3b0'), true) })
      shine.put((q) => { const [p, r] = [on(rail - 0.12, a, y - 1.3), on(rail - 0.12, b, y - 1.3)]; q.triangles([[p[0], p[1] - 0.5, p[2]], [r[0], r[1] - 0.5, r[2]], [r[0], r[1] + 0.5, r[2]], [p[0], p[1] - 0.5, p[2]], [r[0], r[1] + 0.5, r[2]], [p[0], p[1] + 0.5, p[2]]], band) })
      // what holds up its edge: it swells in the middle, as if it had eaten something
      if (i % 4 === 2 && !(k === 1 && hall(on(rail, a)[0] + 6, on(rail, a)[2], 5)) && !opened(k, a, 0.05)) {
        const [x, , z] = on(rail + 1.6, a)
        const base = FLOORS[k - 1].y
        side(a).put((q) => { can(q, 0, 0, 0, 1.4, 1, DEEP, 10); can(q, 0, 1, 0, 0.7, 5, PALE, 10, 1.15); can(q, 0, 6, 0, 1.15, 5, PALE, 10, 0.7); can(q, 0, 11, 0, 0.7, 5.6, band, 10, 2) }, x, base, z)
        s.walls.push({ x, z, w: 2, d: 2, turn: 0, low: base ? base : undefined, high: base + 17 })
      }
    }
  }
  yield
  // over all of the shops a parapet, and its roof, with whatever was too big for a shop
  for (let i = 0; i < SHOPS; i++) {
    const [a, b] = [GATE + i * span, GATE + (i + 1) * span]
    side((a + b) / 2).put((q, f) => {
      const [p, r, u, v] = [on(132, a, TOP), on(132, b, TOP), on(BACK, b, TOP), on(BACK, a, TOP)]
      const down = (c: Corner, y: number): Corner => [c[0], y, c[2]]
      q.triangles([p, r, u, p, u, v], LILAC); poly(q, [down(p, 72.6), down(r, 72.6), down(r, 79), down(p, 79)], WHITE); q.triangles([down(p, 72.6), down(r, 72.6), down(on(138, b), 72.6), down(p, 72.6), down(on(138, b), 72.6), down(on(138, a), 72.6)], LILAC)
      // its back, for those who parked on the other side
      poly(q, [down(v, 0), down(u, 0), down(u, 80), down(v, 80)], paint(['#8f7fd0', '#7a69c0', '#a08fdc'][i % 3]))
      for (let k = 0; k < 4; k++) { const m = (t: number, y: number): Corner => { const c = on(BACK + 0.4, a + (b - a) * t); return [c[0], y, c[2]] }; for (const t of [0.2, 0.6]) if ((i * 7 + k * 3) % 5) { const w: Corner[] = [m(t, k * 19 + 6), m(t + 0.22, k * 19 + 6), m(t + 0.22, k * 19 + 13), m(t, k * 19 + 13)]; poly(q, w, (i + k) % 3 ? GOLD : CYAN, false); f.line(...w, w[0]) } }
      f.line(down(p, 75), down(r, 75))
    })
  }
  // where the ring is cut open for the gate, one sees how it is made
  for (const e of [-1, 1]) {
    const a = e * GATE
    const o = e < 0 ? west : east
    o.put((q, f) => {
      for (let k = 0; k < 4; k++) { const { y, wall } = FLOORS[k]; const w: Corner[] = [on(wall - 0.6, a, y), on(BACK, a, y), on(BACK, a, y + 19), on(wall - 0.6, a, y + 19)]; poly(q, w, paint(['#8f7fd0', '#ff8fc4', '#5fd8e0', '#ffd45c'][k])); f.line(on(wall, a, y + 9), on(BACK, a, y + 9)) }
      poly(q, [on(132, a, TOP), on(BACK, a, TOP), on(BACK, a, 80), on(132, a, 79)], WHITE)
    })
    // two that stand at the gate, and hold up a light each
    const [x, , z] = on(122, e * 0.33)
    o.put((q) => { can(q, 0, 0, 0, 5, 3, DEEP, 16); for (let i = 0; i < 9; i++) can(q, 0, 3 + i * 6, 0, 2.6 - i * 0.12, 6, i % 2 ? WHITE : PINK, 14); can(q, 0, 57, 0, 1.6, 2, GOLD, 14, 5); q.add(new T.SphereGeometry(5.4, 18, 12).translate(0, 63, 0), CYAN, 60); q.add(new T.RingGeometry(7, 9.6, 30).rotateX(-1.25).rotateZ(e * 0.3).translate(0, 63, 0), GOLD, 90) }, x, 0, z)
    s.wall(x, z, 9, 9, 60)
  }
  for (const [text, a, y, ink] of [['EVERYTHING, AND ALSO MORE', -GATE, 28, '#2a2050'], ['OPEN IN ALL UNIVERSES BUT ONE', GATE, 47, '#2a2050'], ['3 FOR 4', -GATE, 66, '#2a2050'], ['NOW WITH A FOURTH FLOOR', GATE, 66, '#2a2050']] as const) { const [x, , z] = on(139, a, y); signs.push({ text, high: 4, ink, at: [x - Math.sign(a) * 0.3 * Math.cos(a), y, z + 0.3 * Math.sin(Math.abs(a))], turn: a < 0 ? a + Math.PI / 2 : a - Math.PI / 2, most: 25 }) }
  yield

  // ---------- the moving stairs ----------
  /** Where the rail of a floor is open, because something arrives there. */
  function opened(k: number, a: number, more = 0) {
    const t = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))
    if (k === 1) return Math.abs(t - rad(52)) < 0.055 + more
    if (k === 2) return (t > rad(124.6) - more && t < rad(131) + more) || Math.abs(t - Math.PI / 2) < 0.052 + more
    return k === 3 && t < rad(44.4) + more && t > rad(38) - more
  }
  for (const e of [-1, 1]) for (const { k, r, from, to } of STAIRS) {
    const [y0, y1] = [FLOORS[k].y, FLOORS[k + 1].y]
    const [p, t] = k === 0 ? [on(56, e * rad(from)), on(92.4, e * rad(to))] : [on(r, e * rad(from)), on(r, e * rad(to))]
    const [dx, dz] = [t[0] - p[0], t[2] - p[2]]
    const l = Math.hypot(dx, dz)
    const turn = Math.atan2(dx, dz)
    const [mx, mz] = [(p[0] + t[0]) / 2, (p[2] + t[2]) / 2]
    s.floors.push({ x: mx, z: mz, w: 7, d: l, turn: deg(turn), y: (y0 + y1) / 2, slope: (y1 - y0) / l })
    const o = side(e * rad(from))
    const h = (v: number) => y0 + ((v + l / 2) / l) * (y1 - y0)
    o.put((q, f) => {
      const steps = 26
      for (let i = 0; i < steps; i++) { const [a, b] = [-l / 2 + (i * l) / steps, -l / 2 + ((i + 1) * l) / steps]; const y = h((a + b) / 2); q.triangles([[-3.2, y, a], [3.2, y, a], [3.2, y, b], [-3.2, y, a], [3.2, y, b], [-3.2, y, b]], i % 2 ? STEEL : paint('#b8b2d8')); q.triangles([[-3.2, y - 0.8, a], [3.2, y - 0.8, a], [3.2, y, a], [-3.2, y - 0.8, a], [3.2, y, a], [-3.2, y, a]], GOLD); f.line([-3.2, y, a], [3.2, y, a]) }
      for (const x of [-3.7, 3.7]) { poly(q, [[x, h(-l / 2) - 0.4, -l / 2], [x, h(l / 2) - 2.4, l / 2], [x, h(l / 2) + 2.8, l / 2], [x, h(-l / 2) + 2.8, -l / 2]], [PINK, CYAN, GOLD][k]); bar(q, [x, h(-l / 2) + 3, -l / 2 - 1], [x, h(l / 2) + 3, l / 2 + 1], 0.7, INK) }
      q.triangles([[-3.7, y0 - 0.4, -l / 2], [3.7, y0 - 0.4, -l / 2], [3.7, y1 - 2.4, l / 2], [-3.7, y0 - 0.4, -l / 2], [3.7, y1 - 2.4, l / 2], [-3.7, y1 - 2.4, l / 2]], DEEP)
    }, mx, 0, mz, turn)
    // one doesn't get in from the side of it, and not off either
    for (const x of [-3.7, 3.7]) for (let i = 0; i < 6; i++) { const v = -l / 2 + ((i + 0.5) * l) / 6; const [wx, wz] = [mx + x * Math.cos(turn) + v * Math.sin(turn), mz - x * Math.sin(turn) + v * Math.cos(turn)]; const b = h(v - l / 12); s.walls.push({ x: wx, z: wz, w: 0.5, d: l / 6, turn: deg(turn), low: b > 9 ? b - 3 : k ? y0 + 0.1 : undefined, high: h(v + l / 12) + 3 }) }
    if (k) { // it arrives on a piece of floor that sticks out
      const [a0, a1] = [rad(Math.min(to, k === 1 ? 131 : 38)), rad(Math.max(to, k === 1 ? 131 : to))]
      const { rail } = FLOORS[k + 1]
      const y = y1
      o.put((q) => { const pad = (yy: number): Corner[] => [on(r - 4.4, e * a0, yy), on(rail + 0.6, e * a0, yy), on(rail + 0.6, e * a1, yy), on(r - 4.4, e * a1, yy)]; poly(q, pad(y), paint('#e6dbf4')); poly(q, pad(y - 2), DEEP); const [c, d] = [on(r - 4.4, e * a0, y), on(r - 4.4, e * a1, y)]; poly(q, [c, d, [d[0], y - 2, d[2]], [c[0], y - 2, c[2]]], WHITE); const up = (m: Corner, by: number): Corner => [m[0], m[1] + by, m[2]]; bar(q, up(c, 3.4), up(d, 3.4), 0.5, WHITE); poly(q, [up(c, 0.4), up(d, 0.4), up(d, 3), up(c, 3)], CYAN, false); const [m0, m1] = k === 1 ? [on(r - 4.4, e * a1, y), on(rail, e * a1, y)] : [on(r - 4.4, e * a0, y), on(rail, e * a0, y)]; bar(q, up(m0, 3.4), up(m1, 3.4), 0.5, WHITE); poly(q, [up(m0, 0.4), up(m1, 0.4), up(m1, 3), up(m0, 3)], CYAN, false) })
    }
  }
  const pads = STAIRS.slice(1).map(({ k, r, to }) => { const end = k === 1 ? 131 : 38; return { y: FLOORS[k + 1].y, a: rad(Math.min(to, end)), b: rad(Math.max(to, end)), end: rad(end), r: r - 4.4, rail: FLOORS[k + 1].rail } })
  yield

  // ---------- where one can stand, and where not ----------
  const polar = (x: number, z: number) => ({ r: Math.hypot(x, z - C), a: Math.abs(Math.atan2(x, z - C)) })
  s.decks.push((x, z) => {
    const { r, a } = polar(x, z)
    if (r > BACK) return []
    const all: number[] = []
    if (r < DISC || (Math.abs(z - C) < 5 && r < 105)) all.push(38)
    if (a > GATE) for (let k = 1; k < 4; k++) if (r > FLOORS[k].rail && r < FLOORS[k].wall + 2) all.push(FLOORS[k].y)
    for (const p of pads) if (a >= p.a && a <= p.b && r > p.r && r < p.rail + 1) all.push(p.y)
    return all
  })
  s.pushes.push((x, z, y, wide) => {
    let { r, a } = polar(x, z)
    if (r > BACK + wide + 2) return [x, z]
    const way = x < 0 ? -1 : 1
    const put = (rr: number, aa: number): [number, number] => { ;[r, a] = [rr, aa]; const [u, , v] = on(rr, way * aa); [x, z] = [u, v]; return [u, v] }
    const k = y > 56 ? 3 : y > 37 ? 2 : y > 18 ? 1 : 0
    const { rail, wall } = FLOORS[k]
    // from outside, and through the gate, one runs into the building
    const inn = k === 0 && hall(x, z, -wide)
    if (y < TOP && r > wall - wide && !inn) {
      if (a > GATE) { const outs = BACK + wide - r; const ins = r - (wall - wide); const by = (a - GATE) * r + wide; if (k === 0 && by < outs && by < ins) return put(r, GATE - wide / r); if (outs < ins) return put(BACK + wide, a); put(wall - wide, a) } else if (a > GATE - wide / r && r > wall) return put(r, GATE - wide / r)
    }
    if (!k) return [x, z]
    // the rails
    const low = FLOORS[k].y
    if (y > low + 3.4) return [x, z]
    const bridge = k === 2 && Math.abs(z - C) < 5
    if (k === 2 && r < rail && (r < DISC + 1 || bridge || (Math.abs(z - C) < 6 && r < rail - 2))) {
      const half = 5 - wide
      if (r < DISC - wide) { if (r < 6 + wide) return [Math.sin(way * a) * (6 + wide), C + Math.cos(a) * (6 + wide)]; return [x, z] }
      if (Math.abs(z - C) < 7 && r > Math.sqrt(Math.max(0, (DISC - wide) ** 2 - half * half))) return [x, C + Math.max(-half, Math.min(half, z - C))]
      return put(DISC - wide, a)
    }
    const pad = pads.find((p) => p.y === low && a > p.a - 0.03 && a < p.b + 0.01 && r > p.r - 2 && r < rail + wide)
    if (pad) { const [l, h] = pad.end === pad.b ? [0, pad.b - wide / r] : [pad.a + wide / r, 9]; return put(Math.max(pad.r + wide, r), Math.max(l, Math.min(h, a))) }
    if (r < rail + wide && r > rail - 3 && a > GATE - 0.02 && !opened(k, a, -wide / rail)) return put(rail + wide, a)
    if (a < GATE + wide / r && a > GATE - 0.1 && r > rail) return put(r, GATE + wide / r)
    return [x, z]
  })
  yield

  // ---------- the middle ----------
  court.put((q, f) => {
    const stone = made('plaster', '#d8c8f0', { size: 2 })
    can(q, 0, 0, 0, 21, 1.4, DEEP, 40, 20.4); q.add(new T.CylinderGeometry(20, 20.4, 2.6, 40, 1, true).translate(0, 1.3, 0), stone, 40); q.add(new T.RingGeometry(18.4, 20.2, 40).rotateX(-Math.PI / 2).translate(0, 2.6, 0), WHITE, 30); q.flat(ring(40, 18.5), () => 2, GOO)
    for (const r of [15.6, 12, 8.6]) { const p = ring(32, r).map(([x, z]): Corner => [x, 2.04, z]); f.line(...p, p[0]) }
    // a stem, and what stands on it
    for (let i = 0; i < 7; i++) can(q, 0, 2 + i * 4.6, 0, 4.6 - Math.sin((i / 7) * Math.PI) * 1.6, 4.6, i % 2 ? PALE : LILAC, 18, 4.6 - Math.sin(((i + 1) / 7) * Math.PI) * 1.6)
    can(q, 0, 30.4, 0, 5, 5.4, DEEP, 28, DISC); q.add(new T.CylinderGeometry(DISC, DISC, 2.2, 40, 1, true).translate(0, 36.9, 0), WHITE, 40); q.flat(ring(40, DISC), () => 38, made('ashlar', '#e6dbf4', { size: 2 }))
    // bridges, the rails of both, and a tube of light below
    for (const e of [-1, 1]) {
      box(q, e < 0 ? -105 : DISC - 1, 35.8, -5, 82, 2.2, 10, paint('#d6c9ec'))
      for (const z of [-4.9, 4.9]) for (let i = 0; i < 9; i++) { const [a, b] = [e * (DISC - 0.4 + i * 8.98), e * (DISC - 0.4 + (i + 1) * 8.98)]; poly(q, [[a, 38.5, z], [b, 38.5, z], [b, 41, z], [a, 41, z]], paint('#bfeaf2'), false); bar(q, [a, 38, z], [a, 41.4, z], 0.36, STEEL); bar(q, [a, 41.4, z], [b, 41.4, z], 0.5, WHITE) }
      for (let i = 0; i < 4; i++) { const p = Array.from({ length: 9 }, (_, m): Corner => [e * (28 + i * 19 + m * 2.3), 35.6 - Math.sin((m / 8) * Math.PI) * 3, 0]); for (let m = 0; m < 8; m++) bar(q, p[m], p[m + 1], 0.8, DEEP) }
    }
    const open = Math.asin(5 / DISC)
    for (const e of [0, Math.PI]) for (let i = 0; i < 16; i++) { const [a, b] = [i, i + 1].map((m) => e - Math.PI / 2 + open + (m / 16) * (Math.PI - open * 2)); const p = (t: number, y: number): Corner => [Math.sin(t) * (DISC - 0.4), y, Math.cos(t) * (DISC - 0.4)]; poly(q, [p(a, 38.5), p(b, 38.5), p(b, 41), p(a, 41)], i % 4 === 0 ? PINK : paint('#bfeaf2'), false); bar(q, p(a, 38), p(a, 41.4), 0.36, STEEL); bar(q, p(a, 41.4), p(b, 41.4), 0.5, WHITE) }
    // a round bench, and a map that is not quite up to date
    q.add(new T.CylinderGeometry(6, 6, 1.6, 24, 1, true).translate(0, 38.8, 0), PINK, 40); q.add(new T.RingGeometry(4.2, 6, 24).rotateX(-Math.PI / 2).translate(0, 39.6, 0), GOLD, 40); can(q, 0, 38, 0, 4.2, 6, PALE, 18, 2.4); can(q, 0, 44, 0, 2.4, 4, DEEP, 18, 6)
    box(q, 12, 38, 9, 0.6, 5, 0.6, STEEL); box(q, 9.4, 41, 8.6, 6, 4, 0.5, INK)
  }, 0, 0, C)
  yield
  // what falls over the edge of it, all day
  shine.put((q) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + 0.31; const w = i % 2 ? 0.075 : 0.045; const at = (r: number, y: number, t: number): Corner => [Math.sin(t) * r, y, Math.cos(t) * r]; const rows = [[24.2, 37], [24.6, 35], [23, 24], [20.4, 12], [16.8, 2.1]]; for (let k = 0; k < 4; k++) { const [[r0, y0], [r1, y1]] = [rows[k], rows[k + 1]]; const [w0, w1] = [w * (1 - k * 0.14), w * (1 - (k + 1) * 0.14)]; q.triangles([at(r0, y0, a - w0), at(r0, y0, a + w0), at(r1, y1, a + w1), at(r0, y0, a - w0), at(r1, y1, a + w1), at(r1, y1, a - w1)], GOO); q.triangles([at(r0 + 0.1, y0, a - w0 * 0.3), at(r0 + 0.1, y0, a + w0 * 0.1), at(r1 + 0.1, y1, a + w1 * 0.1), at(r0 + 0.1, y0, a - w0 * 0.3), at(r1 + 0.1, y1, a + w1 * 0.1), at(r1 + 0.1, y1, a - w1 * 0.3)], paint('#c8ffb8')) } } }, 0, 0, C)
  s.pushes.push((x, z, y, wide) => { const d = Math.hypot(x, z - C); return y < 18 && d < 20.6 + wide ? [(x / (d || 1)) * (20.6 + wide), C + ((z - C) / (d || 1)) * (20.6 + wide)] : [x, z] })
  const drop = posed((q) => q.add(new T.SphereGeometry(0.5, 8, 6).scale(1, 1.5, 1), paint('#c8ffb8'), 60))
  const drops = Array.from({ length: 30 }, (_, i) => ({ i: glad.add(drop), a: ((i % 10) / 10) * 6.283 + 0.31, at: i / 30 }))
  s.turns.push((_, t) => { for (const o of drops) { const u = (o.at + t * 0.45) % 1; const r = 24.7 - u * u * 7.6; glad.set(o.i, Math.sin(o.a) * r, 37 - u * u * 35, C + Math.cos(o.a) * r, 0, 0.7 + 0.5 * u) } glad.moved() })
  yield
  // and the planet. It is for sale, but nobody has a bag for it
  const planet = new T.Group()
  new Pile().put((q) => {
    const g = new T.IcosahedronGeometry(14, 4)
    const p = g.getAttribute('position')
    const [sea, land, hill, ice] = ['#ff9a5c', '#ff6f8c', '#c84f9c', '#ffe9c0'].map(paint)
    for (let i = 0; i < p.count; i += 3) { const c = [0, 1, 2].map((m): Corner => [p.getX(i + m), p.getY(i + m), p.getZ(i + m)]); const [x, y, z] = c[0].map((_, m) => (c[0][m] + c[1][m] + c[2][m]) / 42); const v = Math.sin(x * 4 + z * 2) + Math.cos(y * 5 - x * 2) + Math.sin(z * 5 + y * 3) * 0.7; q.triangles(c, Math.abs(y) > 0.86 ? ice : v > 1.2 ? hill : v > 0.3 ? land : sea) }
    for (let i = 0; i < 26; i++) { const t = i * 2.4; const y = Math.sin(i * 1.7) * 0.7; const r = Math.sqrt(1 - y * y) * 14.3; box(q, Math.cos(t) * r - 0.5, y * 14.3 - 0.5, Math.sin(t) * r - 0.5, 1, 1.4, 1, GOLD) }
  }).build(planet, { dress: vivid(0.3) })
  const hoop = new T.Group()
  new Pile().put((q) => { for (const [a, b, c] of [[19, 22.6, CYAN], [23.2, 25, WHITE], [25.8, 27.6, PINK]] as const) q.add(new T.RingGeometry(a, b, 56).rotateX(-Math.PI / 2), c, 90) }).build(hoop, { shadow: false })
  const moon = posed((q) => { q.add(new T.IcosahedronGeometry(2.6, 1), GOLD, 30); for (let i = 0; i < 5; i++) orb(q, Math.cos(i * 2.4) * 2, Math.sin(i * 3.1) * 1.6, Math.sin(i * 2.4) * 2, 0.7, paint('#e89a2a'), 6) })
  const moons = [live.add(moon), live.add(moon)]
  planet.position.set(0, 73, C); hoop.position.copy(planet.position); hoop.rotation.set(0.3, 0, 0.24)
  s.root.add(planet, hoop)
  s.turns.push((_, t) => { planet.rotation.y = t * 0.12; planet.position.y = hoop.position.y = 73 + Math.sin(t * 0.5) * 1.2; hoop.rotation.y = -t * 0.05; moons.forEach((m, i) => live.set(m, Math.cos(t * 0.3 + i * 2.6) * 33, 73 + Math.sin(t * 0.3 + i * 2.6) * 9 + i * 5, C + Math.sin(t * 0.3 + i * 2.6) * 33, t, 1 - i * 0.35)) })
  s.act(11, C + 6, 6, 'E: look for yourself on the map', () => say(pick(['YOU ARE HERE. The pin is in four places', 'It says that you are on the way to HATS. You had no such plan', 'There is a fifth floor on it. Somebody has crossed it out, and somebody else has written: “no, there is”'])), 38)
  signs.push({ text: 'YOU ARE HERE, PROBABLY', high: 1.1, ink: '#7dff6a', at: [12.4, 43.6, C + 8.5], turn: Math.PI, most: 5.4 }, { text: 'YOU ARE HERE, PROBABLY', high: 1.1, ink: '#7dff6a', at: [12.4, 43.6, C + 9.2], most: 5.4 })
  yield
  // the name of all this, over the back of it, where one sees it first
  for (let i = 0; i < 11; i++) { const c = 'ZORBO PLAZA'[i]; if (c === ' ') continue; const a = Math.PI + (5 - i) * 0.105 + Math.sign(5 - i) * 0.24; const [x, , z] = on(131, a); signs.push({ text: c, high: 27, ink: ['#ff6fb4', '#ffc93a', '#3fd6e0'][i % 3], at: [x, 92, z], turn: inward(a) }); back.put((q) => { bar(q, [0, -14, -3], [0, 8, -3], 0.8, STEEL); bar(q, [-6, -6, -3], [6, -6, -3], 0.5, STEEL) }, x, 90, z, inward(a)) }
  yield

  // ---------- the rings to step through, all along the back. They are blue, as every gate is that the Office has signed for ----------
  const ways: [string, string, Emblem, (how: How) => void][] = [['Home', '#2fc4b2', 'home', home], ['Exo', '#ffe08a', 'exo', (how) => go({ space: 'exo', site: 'exo' }, how)], ['Sugarfall', '#ff7ab5', 'sugarfall', (how) => go({ space: 'candy', site: 'sugarfall' }, how)], ['The First Draft', '#e9e0ca', 'draft', (how) => go({ space: 'draft', site: 'draft' }, how)], ['Twin Dunes', '#ffb84a', 'dunes', (how) => go({ space: 'twindunes', site: 'dunes' }, how)], ['The Last Stop', '#ff6a3a', 'laststop', (how) => go({ space: 'diner', site: 'laststop' }, how)], ['Next Thursday', '#c89ae0', 'thursday', (how) => go({ space: 'thursday', site: 'thursday' }, how)]]
  ways.forEach(([name, color, of, to], i) => {
    const a = ((i - 3) / 3) * 0.92
    const [x, z] = [Math.sin(a) * 84, C - Math.cos(a) * 84]
    s.portal(x, z, -a, BLUE.color, name, to, 0, { of, color })
    back.put((q) => { can(q, 0, 0, 0, 9, 0.5, paint(color), 24); can(q, 0, 0.5, 0, 8, 0.2, WHITE, 24); for (const k of [-8, 8]) { can(q, k, 0, 1, 0.8, 5, DEEP, 10); orb(q, k, 5.7, 1, 1, paint(color), 10) } }, x, 0.1, z, -a)
    for (const k of [-8, 8]) s.wall(x + k * Math.cos(-a) + Math.sin(-a), z - k * Math.sin(-a) + Math.cos(-a), 1.6, 1.6, 6)
  })
  signs.push({ text: 'DEPARTURES', high: 5.4, ink: '#fff6ff', under: '#2a2050', at: [0, 24.6, C - 91.4], most: 40 })
  s.portal(on(129, Math.PI)[0], on(129, Math.PI)[2], 0, BLUE.color, 'Anywhere at all', (how) => go(pick<Bound>([{ space: 'mars', site: 'jezero' }, { space: 'mercury', site: 'mercury' }, { space: 'pluto', site: 'pluto' }, { space: 'trappiste' }, { space: 'keplerb' }, { space: 'moon', site: 'tycho' }]), how), 57, { of: 'anywhere', color: '#c08bff' })
  back.put((q, f) => { box(q, -32, 0, -4, 64, 19, 1, INK); for (let i = 0; i < 60; i++) { const [x, y] = [((i * 37) % 60) - 30, 1.5 + ((i * 23) % 16)]; const r = 0.2 + (i % 4) * 0.12; q.triangles([[x - r, y, -2.9], [x + r, y, -2.9], [x, y + r * 1.8, -2.9]], paint(BRIGHT[i % 8])) } f.line([-32, 0.2, -2.9], [32, 0.2, -2.9]) }, 0, 57, C - 136)
  s.act(0, C - 118, 5, 'E: read the small print', () => say('“Anywhere at all” means anywhere at all. The mall is not liable for all'), 57)
  yield

  // ---------- to the right: Pixel & Tentacle ----------
  const [X0, X1] = [99, 146]
  east.put((q, f) => {
    const [out, inn, trim] = ['#3a2a78', '#54409c', '#ff6fd0'].map(paint)
    q.flat([[X0, C - 30], [X1, C - 30], [X1, C + 30], [X0, C + 30]], () => 0.3, made('checker', '#7a62c8', { size: 3 })); q.flat([[X0, C - 30], [X1, C - 30], [X1, C + 30], [X0, C + 30]], () => 16, out)
    box(q, X1, 0, C - 30, 1, 16, 60, inn); for (const z of [C - 31, C + 30]) box(q, X0, 0, z, X1 - X0, 16, 1, inn)
    for (const z of [C - 31, C - 11, C + 9, C + 29]) { box(q, X0 - 1, 0, z, 2, 16, 2, trim); f.line([X0 - 1.04, 0, z + 1], [X0 - 1.04, 16, z + 1]) }
    box(q, X0 - 1.6, 11.4, C - 32, 2.4, 6.4, 64, INK, true, trim)
    // eight arms along the wall, holding on to things
    for (let i = 0; i < 8; i++) { const z = C - 26 + i * 7.4; let p: Corner = [X1 - 0.4, 15, z]; for (let k = 1; k < 9; k++) { const r: Corner = [X1 - 0.6 - k * 0.24, 15 - k * 1.3, z + Math.sin(k * 0.9 + i) * 2]; bar(q, p, r, 1.7 - k * 0.16, i % 2 ? trim : paint('#a98bff')); p = r } orb(q, p[0] - 0.4, p[1], p[2], 0.7, paint(BRIGHT[i]), 8) }
    // a counter with prizes that nobody has enough tickets for
    box(q, 126, 0.3, C + 20, 18, 3.6, 3, trim, true, WHITE); box(q, 126, 0.3, C + 28.6, 18, 11, 1, INK)
  })
  for (const z of [C - 30.5, C + 30.5]) s.wall(122, z, 50, 1.6, 17)
  s.wall(X1 + 0.6, C, 1.6, 62, 17); s.wall(135, C + 21.5, 18, 3, 4)
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) east.put((q) => EMBLEMS[(i * 5 + j * 7) % 12](q, paint(BRIGHT[(i + j * 3) % 8])), 128 + i * 2.9, 5.4 + j * 3.4, C + 28, Math.PI, 0.38)
  signs.push({ text: 'PIXEL & TENTACLE', high: 5, ink: '#ffe45c', at: [X0 - 1.8, 14.6, C], turn: -Math.PI / 2, most: 46 }, { text: 'PRIZES (9,000,000 TICKETS)', high: 1.2, ink: '#7dff6a', at: [135, 10.4, C + 28.4], turn: Math.PI, most: 17 })
  s.lamp(120, 12, C - 14, '#ff9ae8', 60); s.lamp(120, 12, C + 14, '#9ae8ff', 60)
  shine.put((q) => { for (const z of [-24, -8, 8, 24]) box(q, 101, 15.4, C + z - 0.3, 44, 0.4, 0.6, z % 16 ? CYAN : PINK, false) })
  s.someone('Tentacle', 'squid', '#ff6fd0', '#5cf5ff', 135, C + 25, 0, ['Pixel is on a break. It has been a long break. He is in the machine by the wall', 'For nine million tickets you get a comb. It is a very good comb'], 0)
  const cabinet = (c: string, d: string): Draw => (q, f) => { const [a, b] = [c, d].map(paint); poly(q, [[-1.7, 0, 1.6], [-1.7, 0, -1.6], [-1.7, 8, -1.6], [-1.7, 8, 0.9], [-1.7, 6.6, 0], [-1.7, 4.4, 0.4], [-1.7, 3.7, 1.6]], a); poly(q, [[1.7, 0, 1.6], [1.7, 0, -1.6], [1.7, 8, -1.6], [1.7, 8, 0.9], [1.7, 6.6, 0], [1.7, 4.4, 0.4], [1.7, 3.7, 1.6]], a); poly(q, [[-1.7, 0, 1.5], [1.7, 0, 1.5], [1.7, 3.7, 1.5], [-1.7, 3.7, 1.5]], b); poly(q, [[-1.7, 3.7, 1.6], [1.7, 3.7, 1.6], [1.7, 4.4, 0.4], [-1.7, 4.4, 0.4]], INK); poly(q, [[-1.7, 6.8, 0.9], [1.7, 6.8, 0.9], [1.7, 8, 0.9], [-1.7, 8, 0.9]], paint('#fff3b0')); poly(q, [[-1.7, 8, 0.9], [1.7, 8, 0.9], [1.7, 8, -1.6], [-1.7, 8, -1.6]], b); poly(q, [[-1.7, 0, -1.6], [1.7, 0, -1.6], [1.7, 8, -1.6], [-1.7, 8, -1.6]], b); bar(q, [-0.8, 4, 1], [-0.8, 4.8, 1.1], 0.16, STEEL); orb(q, -0.8, 4.9, 1.1, 0.24, paint('#ff5b6e'), 7); for (let i = 0; i < 3; i++) orb(q, 0.3 + i * 0.45, 4.1, 1.1, 0.16, paint(BRIGHT[i * 2]), 5); f.line([-1, 1, 1.54], [1, 1, 1.54], [1, 2.8, 1.54], [-1, 2.8, 1.54], [-1, 1, 1.54]) }
  const picture = (c: string, i: number): Draw => (q) => { sheet(q, -1.5, 4.6, 0.3, 3, 2, INK); const a = paint(c); for (let k = 0; k < 7; k++) sheet(q, -1.3 + ((k * 5 + i) % 9) * 0.28, 4.8 + ((k * 3 + i) % 5) * 0.34, 0.34, 0.3, 0.3, a) }
  const screens = Array.from({ length: 2 }, () => new Pile())
  const machine = (x: number, z: number, turn: number, i: number) => { east.put(cabinet(['#ff6fd0', '#5cf5ff', '#ffe45c', '#7dff6a', '#ff8f5c'][i % 5], ['#3a2a78', '#a98bff', '#4f9bff'][i % 3]), x, 0.3, z, turn); screens[i % 2].put(picture(['#ff6fd0', '#5cf5ff', '#ffe45c', '#7dff6a', '#ff8f5c'][i % 5], i), x, 0.3, z, turn); s.wall(x, z, 3.4, 3.4, 8) }
  const games = ['LEFT TURNS ONLY', 'TAX SEASON II', 'SAD RACER', 'EGG', 'ANTS vs LAWYERS']
  games.forEach((name, i) => {
    const [x, z] = [107 + i * 8, C - 26]
    machine(x, z, 0, i)
    signs.push({ text: name, high: 0.9, ink: '#2a2050', at: [x, 7.7, z + 0.98], most: 3.2 })
    let best = 0
    s.act(x, z + 3.4, 3.6, `E: play ${name} for $1`, buy(1, () => {
      sound.beep(false)
      const got = Math.round(Math.random() ** 2 * 9000) * 10
      say(`${name}: ${got.toLocaleString('en-US')} points${got > best ? '. A new record, for you' : ''}${got > 70_000 ? '. It spits out $15' : ''}`)
      if (got > 70_000) earn('prize', 15), sound.coin()
      best = Math.max(best, got)
    }))
  })
  for (let i = 0; i < 6; i++) { machine(110 + i * 4.2, C - 4.4, 0, i + 5); machine(110 + i * 4.2, C - 8.2, Math.PI, i + 8) }
  const shown = screens.map((p) => p.build(s.root, { lit: true }))
  s.turns.push((_, t) => shown.forEach((g, i) => { g.position.y = Math.sin(t * 2.2 + i * 2) > 0.6 ? 0.1 : 0 }))
  { // somebody else’s answer to the same question
    const [x, z] = [112, C + 23]
    east.put((q) => {
      box(q, -1.8, 0, -1.8, 3.6, 2.4, 3.6, CYAN); box(q, -1.8, 2.4, -1.9, 3.6, 4.4, 1, paint('#23607a')); sheet(q, -1.4, 3.2, -0.86, 2.8, 2.8, GOO)
      q.add(new T.SphereGeometry(1.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 6.8, -1), GOLD, 60); bar(q, [0, 8.1, -1], [0, 11, -1.6], 0.3, INK); orb(q, 0, 11.2, -1.6, 0.5, PINK, 8); for (const k of [-1, 1]) { bar(q, [k * 1.8, 4, -1], [k * 3.4, 5.4, -0.4], 0.4, STEEL); orb(q, k * 3.6, 5.6, -0.4, 0.6, PINK, 8) }
    }, x, 0.3, z, Math.PI)
    signs.push({ text: 'WHERE ARE THEY NOW', high: 0.9, ink: '#fff6ff', under: '#23607a', at: [x, 2, z - 1.9], turn: Math.PI, most: 3.5 })
    s.wall(x, z, 3.8, 3.8, 8)
    let busy = false
    s.act(x, z - 3, 6, () => (busy ? 'It is looking' : 'E: ask WHERE ARE THEY NOW about the other you, $5'), () => {
      if (busy) return
      buy(5, () => {
        busy = true
        sound.warp('charge')
        say('It hums, and turns a great many pages')
        s.later(2.6, () => { busy = false; sound.chime(true); say(pick(OTHERS)); if (Math.random() < 0.3) s.later(3, () => { earn('prize', 20); sound.coin(); say('They sent you something  +$20') }) })
      })()
    })
  }
  yield

  // ---------- to the left: the market, since a mall was not enough ----------
  const wares: [string, string, string, number, Shape, string, () => void][] = [
    ['HOT THINGS', '#ff8f5c', 'a hot thing', 4, 'stilt', '#8fd66a', () => say(pick(['It was hot. It was a thing. You would have it again', 'It moved a little. That is how one knows it is fresh', 'You taste a color you have no word for']))],
    ['EYES, USED', '#5cf5ff', 'an eye', 12, 'blob', '#c08bff', () => say(pick(['It winks at you', 'You put it in your pocket. It looks out', 'It saw your browser history. It says nothing, but it knows']))],
    ['MAPS OF HERE', '#ffe45c', 'a map', 6, 'block', '#ffb4a2', () => say('It is a dot on an empty page, and the words YOU ARE HERE, PROBABLY')],
    ['BOTTLED TUESDAYS', '#ff6fd0', 'a Tuesday', 9, 'squid', '#7ad3c4', () => { say('You drink it. It is Tuesday for a while'); s.hurry(14) }],
  ]
  const booth = (color: string, i: number): Draw => (q, f) => {
    const [c, wood] = [paint(color), paint('#8a5a8a')]
    box(q, -6.4, 0, -1.5, 12.8, 3.4, 3, wood, true, PALE); for (let k = 0; k < 6; k++) f.line([-6 + k * 2.4, 0.1, 1.54], [-6 + k * 2.4, 3.3, 1.54])
    for (const x of [-6, 6]) { bar(q, [x, 0, -7], [x, 11, -7], 0.4, INK); bar(q, [x, 0, 1.4], [x, 9.6, 1.4], 0.4, INK) } box(q, -6.2, 0, -7.6, 12.4, 10.6, 0.5, c)
    for (let j = 0; j < 2; j++) { box(q, -5.8, 4.4 + j * 2.8, -7, 11.6, 0.3, 1.6, PALE); for (let k = 0; k < 6; k++) can(q, -4.8 + k * 1.9, 4.7 + j * 2.8, -6.3, 0.6, 0.9 + ((k * 7 + i) % 3) * 0.4, paint(BRIGHT[(k * 3 + i + j) % 8]), 8, 0.4 + (k % 2) * 0.2) }
    const n = 8; for (let k = 0; k < n; k++) { const [a, b] = [-7.4 + (k * 14.8) / n, -7.4 + ((k + 1) * 14.8) / n]; const m = k % 2 ? WHITE : c; const dip = (u: number, z: number, y: number): Corner => [u, y - Math.sin(((u + 7.4) / 14.8) * Math.PI) * 0.9, z]; poly(q, [dip(a, -8, 11.8), dip(b, -8, 11.8), dip(b, 4, 9.6), dip(a, 4, 9.6)], m, false); poly(q, [dip(a, 4, 9.6), dip(b, 4, 9.6), dip((a + b) / 2, 4.1, 8.2)], m, false); q.line(dip(a, 4, 9.6), dip(b, 4, 9.6)); q.line(dip(a, -8, 11.8), dip(b, -8, 11.8)) }
    for (const u of [-7.4, 7.4]) q.line([u, 11.8, -8], [u, 9.6, 4])
    for (let k = 0; k < 6; k++) { const x = -5 + k * 2; if (i % 4 === 0) { q.add(new T.ConeGeometry(0.7, 1.4, 7).translate(x, 4.1, 0), k % 2 ? c : GOLD, 40); orb(q, x, 4.9, 0, 0.4, paint('#ff5b6e'), 6) } else if (i % 4 === 1) { orb(q, x, 4.1, (k % 2) * 0.8 - 0.4, 0.8, WHITE, 10); orb(q, x, 4.2, (k % 2) * 0.8 + 0.2, 0.4, paint(BRIGHT[k]), 8); orb(q, x, 4.2, (k % 2) * 0.8 + 0.5, 0.2, INK, 6) } else if (i % 4 === 2) { box(q, x - 0.6, 3.4, -0.7, 1.2, 0.2 + (k % 3) * 0.3, 1.6, k % 2 ? PALE : c) } else { can(q, x, 3.4, 0, 0.5, 1.1, paint(BRIGHT[k]), 8); can(q, x, 4.5, 0, 0.24, 0.6, WHITE, 7) } }
  }
  const spots: [number, number, number][] = [[-52, -22, 0.35], [-56, 0, 0], [-52, 22, -0.35], [-41, 41, -0.8], [-78, -10, 0], [-78, 12, 0], [-38, -40, 0.9]]
  spots.forEach(([dx, dz, t], i) => {
    const [x, z, turn] = [dx, C + dz, Math.PI / 2 - (i > 3 && i < 6 ? -Math.PI : 0) - t]
    const own = wares[i]
    const color = own?.[1] ?? BRIGHT[(i * 3) % 8]
    west.put(booth(color, i), x, 0.1, z, turn)
    const out = (v: number): [number, number] => [x + Math.sin(turn) * v, z + Math.cos(turn) * v]
    s.wall(x, z, 12.8, 3, 4, deg(turn)); const w = out(-7.3); s.wall(...w, 12.4, 0.8, 11, deg(turn))
    const b = out(4.3)
    signs.push({ text: own?.[0] ?? ['SOCKS, SINGLE', 'WARM NOISES', 'ADVICE, RAW'][i - 4], high: 1.8, ink: '#2a2050', under: color, at: [b[0], 11.2, b[1]], turn, most: 13, both: true })
    const [who, at] = [out(-4), out(6)]
    if (!own) return void s.someone(['Hem, with socks', 'Old Drum', 'Aunt Vee'][i - 4], (['fur', 'horn', 'mushroom'] as const)[i - 4], ['#8fd66a', '#ffc93a', '#ff8a4a'][i - 4], color, ...who, 0, [['The other one? Everybody asks about the other one', 'Two for the price of two'], ['Put your ear to it. No, the other ear. How many do you have?', 'That one is a purr. It is a loan'], ['Eat something. Then come back and ask again', 'Never buy a planet on the first date']][i - 4], turn + Math.PI)
    const [, , what, cost, shape, skin, got] = own
    s.someone('Whoever sells it', shape, skin, color, ...who, 0, ['Fresh today. Or fresh once', `$${cost}, and I never saw you`], turn + Math.PI)
    s.act(...at, 7, `E: buy ${what} for $${cost}`, buy(cost, () => { sound.munch(); got() }))
  })
  yield
  // a coat rack nobody owns up to: one coat too many, and somebody lives in the pockets
  court.put((q) => { bar(q, [0, 0, 0], [0, 11, 0], 0.5, paint('#8a5a3a')); ['#ff8f5c', '#7dff6a', '#ffe45c', '#ff6fd0', '#5cf5ff'].forEach((c, i) => { const [x, z] = turned(0, 0, i * 72, [0, 2]); bar(q, [0, 9.6, 0], [x, 10.6, z], 0.24, paint('#8a5a3a')); q.add(new T.ConeGeometry(1.25, 6, 9, 1, true).translate(x, 7.2, z), paint(c), 40); bar(q, [x * 0.8, 8.6, z * 0.8], [x * 1.5, 6, z * 1.5], 0.6, paint(c)) }); can(q, 0, 0, 0, 2.4, 0.5, paint('#5b3b2a'), 12) }, 34, 0.1, -46)
  s.wall(34, -46, 4, 4, 10)
  s.act(34, -46, 7, 'E: reach into a coat pocket', () => { sound.step(false, true); say(pick(['It goes in up to the shoulder. There is a draft, and a radio playing', 'Somebody in there hands you a ticket for a coat you never left', 'You find a smaller coat. It has pockets too'])) })
  yield

  // ---------- what stands about ----------
  const plant = (k: number): Draw => (q, f) => {
    can(q, 0, 0, 0, 3.4, 2.2, WHITE, 14, 3.8); can(q, 0, 2.2, 0, 3.4, 0.1, paint('#6a4a7a'), 14)
    const [a, b] = [paint(['#3fb8a0', '#ff8a4a', '#a98bff'][k % 3]), paint(['#7dff6a', '#ffc93a', '#ff6fb4'][k % 3])]
    if (k % 3 === 0) for (let i = 0; i < 7; i++) { const t = i * 0.9; let p: Corner = [0, 2, 0]; for (let j = 1; j < 6; j++) { const r: Corner = [Math.cos(t) * j * j * 0.17, 2 + j * 2.2 - j * j * 0.12, Math.sin(t) * j * j * 0.17]; bar(q, p, r, 0.9 - j * 0.12, a); p = r } orb(q, ...p, 0.8, b, 8) } else if (k % 3 === 1) { bar(q, [0, 2, 0], [0, 9, 0], 1, paint('#6a55ac')); for (let i = 0; i < 4; i++) can(q, 0, 5 + i * 2.6, 0, 4.2 - i * 0.9, 0.9, i % 2 ? b : a, 12, 3 - i * 0.8) } else { bar(q, [0, 2, 0], [0.6, 8, 0], 0.8, paint('#4f9a8a')); q.add(new T.SphereGeometry(3, 12, 8).translate(0.6, 10, 0), a, 60); for (let i = 0; i < 14; i++) { const t = i * 2.4; const y = Math.sin(i * 1.3) * 0.9; const r = Math.sqrt(1 - y * y) * 3; f.line([0.6 + Math.cos(t) * r, 10 + y * 3, Math.sin(t) * r], [0.6 + Math.cos(t) * r * 1.5, 10 + y * 4.5, Math.sin(t) * r * 1.5]); orb(q, 0.6 + Math.cos(t) * r * 1.5, 10 + y * 4.5, Math.sin(t) * r * 1.5, 0.34, b, 5) } }
  }
  const seat: Draw = (q) => { q.add(new T.SphereGeometry(1.7, 12, 6, 0, 6.283, 0, 1.57).translate(-3, 0, 0), PINK, 40); box(q, -3.6, 1.6, -1.2, 7.2, 0.7, 2.4, WHITE); q.add(new T.SphereGeometry(1.7, 12, 6, 0, 6.283, 0, 1.57).translate(3, 0, 0), CYAN, 40) }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26
    const [x, , z] = on(44, a)
    if (Math.abs(x) > 14 || z > C) {
      court.put(i % 2 ? plant(Math.floor(i / 2)) : (q) => { can(q, 0, 0, 0, 1.2, 0.8, DEEP, 10); bar(q, [0, 0, 0], [0, 12, 0], 0.5, INK); for (let k = 0; k < 3; k++) { const t = k * 2.1; bar(q, [0, 11, 0], [Math.cos(t) * 2, 13 + k, Math.sin(t) * 2], 0.3, INK); orb(q, Math.cos(t) * 2, 13.8 + k, Math.sin(t) * 2, 1.05, paint(['#fff3b0', '#8ff4ff', '#ffb0dc'][k]), 10) } }, x, 0.1, z, a)
      s.wall(x, z, i % 2 ? 7 : 1.8, i % 2 ? 7 : 1.8, 12)
    }
    const b = a + 0.26
    const [u, , v] = on(30, b)
    court.put(seat, u, 0.1, v, b); s.wall(u, v, 7, 2.6, 2.4, deg(b))
  }
  yield
  // on both sides of the way in: lamps, things in pots, and two carts for whoever can't wait until they are inside
  for (const k of [-1, 1]) {
    for (const z of [52, 28, 2, -22]) { court.put((q) => { can(q, 0, 0, 0, 1.1, 0.8, DEEP, 10); can(q, 0, 0.8, 0, 0.5, 7.2, INK, 8); can(q, 0, 8, 0, 1.6, 0.4, GOLD, 12); q.add(new T.SphereGeometry(1.5, 12, 8).translate(0, 9.6, 0), paint('#fff3b0'), 60); can(q, 0, 10.8, 0, 1.2, 0.5, GOLD, 12, 0.3) }, k * 18, 0.1, z); s.wall(k * 18, z, 2, 2, 8) }
    for (const [x, z, n_] of [[30, 6, 0], [38, -30, 1], [30, -40, 2]] as const) { court.put(plant(n_ + (k > 0 ? 1 : 0)), k * x, 0.1, z, z, 1.15); s.wall(k * x, z, 8, 8, 12) }
    const [x, z, turn] = [k * 27, -16, -k * 1.1]
    court.put(booth(k < 0 ? '#ffc93a' : '#3fd6e0', k < 0 ? 0 : 3), x, 0.1, z, turn, 0.9)
    s.wall(x, z, 11.6, 3, 4, deg(turn)); s.wall(x - Math.sin(turn) * 6.6, z - Math.cos(turn) * 6.6, 11, 0.8, 10, deg(turn))
    signs.push({ text: k < 0 ? 'FIRST SNACK' : 'LAST SNACK', high: 1.8, ink: '#2a2050', under: k < 0 ? '#ffc93a' : '#3fd6e0', at: [x + Math.sin(turn) * 3.9, 10.2, z + Math.cos(turn) * 3.9], turn, most: 12, both: true })
    s.someone(k < 0 ? 'Bibb, of the first snack' : 'Bobb, of the last snack', k < 0 ? 'bowl' : 'softboiled', k < 0 ? '#ff8a4a' : '#7be06a', '#fff6ff', x - Math.sin(turn) * 3.6, z - Math.cos(turn) * 3.6, 0, k < 0 ? ['Have one now. The next one is forty yards away', 'Don’t buy from Bobb. We are not speaking. We are twins'] : ['It is the last one before outer space, or the first. Depends on where your head is', 'Bibb says hello? No. Bibb would not say that'], turn + Math.PI)
    s.act(x + Math.sin(turn) * 5.4, z + Math.cos(turn) * 5.4, 6, 'E: a snack, $2', buy(2, () => { sound.munch(); say(pick(['It is round, and it is warm. You ask no more', 'It says thank you on the way down', 'Salty. Then sweet. Then a short song'])) }))
  }
  // tables on the galleries, for whoever has walked enough
  for (const k of [1, 2, 3]) for (let i = 0; i < 10; i++) { const a = GATE + 0.2 + (i / 9) * (Math.PI * 2 - GATE * 2 - 0.4); const { y, rail } = FLOORS[k]; if (opened(k, a, 0.16) || STAIRS.some((o) => o.k === k && Math.abs(a) > 0 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > rad(Math.min(o.from, o.to) - 6) && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < rad(Math.max(o.from, o.to) + 6))) continue; const [x, , z] = on(rail + 5, a); side(a).put((q) => { can(q, 0, 0, 0, 1.2, 0.3, INK, 10); bar(q, [0, 0, 0], [0, 2.6, 0], 0.4, INK); can(q, 0, 2.6, 0, 2, 0.3, WHITE, 16); for (const m of [-1, 1]) can(q, m * 3, 0, 0, 0.6, 1.8, paint(BRIGHT[(i + k) % 8]), 10, 1.1); can(q, 0.5, 2.9, 0.3, 0.3, 0.8, paint(BRIGHT[(i + 3) % 8]), 8, 0.45); can(q, -0.7, 2.9, -0.3, 0.7, 0.12, GOLD, 10) }, x, y, z, a); s.walls.push({ x, z, w: 3, d: 3, turn: 0, low: y - 0.5, high: y + 2.9 }) }
  yield

  // ---------- outside: where everybody parked, and the towers ----------
  const roll = s.roll
  const rides = Object.values(RIDES)
  for (const k of [-1, 1]) for (const z of [62, 104, 146]) for (let i = 0; i < 7; i++) { if (roll() < 0.18) continue; const x = k * (38 + i * 20); const j = Math.floor(roll() * 3); far.put(rides[j](BRIGHT[Math.floor(roll() * 8)], BRIGHT[Math.floor(roll() * 8)]), x, 0.1, z, (roll() < 0.5 ? 0 : Math.PI) + (roll() - 0.5) * 0.16, 0.95 + roll() * 0.25); s.wall(x, z, j === 0 ? 13 : 7, 14, 9) }
  signs.push({ text: 'ROW 9,114. REMEMBER IT', high: 1.8, ink: '#2a2050', under: '#ffc93a', at: [-24, 9, 44], both: true }, { text: 'THE WAY OUT (THEY SAY)', high: 1.8, ink: '#2a2050', under: '#3fd6e0', at: [24, 9, 44], both: true })
  for (const x of [-24, 24]) { far.put((q) => bar(q, [0, 0, 0], [0, 9, 0], 0.5, INK), x, 0, 43.9); s.wall(x, 43.9, 1, 1, 9) }
  s.act(-24, 44, 7, 'E: try to remember where you parked', () => say(pick(['It was the row with the green one. All of them have a green one', 'You came by portal. You feel very clever for a moment', 'Somebody is asleep in the space you are thinking of'])))
  const looks = [['#8f7fd0', '#ff8fc4', '#5fd8e0'], ['#5fb8c8', '#ffd45c', '#ff7a9a'], ['#ff9a6a', '#8f6fd0', '#7be0a0'], ['#d98be0', '#5f8fe0', '#ffd45c'], ['#6fc89a', '#ff8a5c', '#a98bff']]
  for (let i = 0; i < 17; i++) { const a = 0.95 + (i / 16) * (Math.PI * 2 - 1.9); const r = 290 + (i % 3) * 38; const h = [150, 230, 185, 280, 170, 210, 250][i % 7]; far.put(folly(i % 6, h, 17 + (i % 4) * 4, looks[i % 5], i * 13 + 5), Math.sin(a) * r, 0, C + Math.cos(a) * r, a) }
  for (let i = 0; i < 22; i++) { const a = 0.6 + (i / 21) * (Math.PI * 2 - 1.2); const r = 430 + (i % 3) * 60; far.put(folly((i * 5 + 2) % 6, 120 + ((i * 53) % 190), 22 + (i % 3) * 6, looks[(i * 2 + 1) % 5], i * 7 + 90), Math.sin(a) * r, 0, C + Math.cos(a) * r, a) }
  yield
  yield* edges(s, far, shine, signs)
  yield

  // ---------- and who is here: everybody ----------
  const people = crowd(s, live, { seed: 41, many: 46 })
  const round = (r: number, y: number, from = 0, to = Math.PI * 2, n_ = 30): Corner[] => Array.from({ length: n_ }, (_, i) => on(r, from + ((to - from) * i) / (from ? n_ - 1 : n_), y))
  const there = (r0: number, r1: number, y: number): Corner[] => [...round(r0, y, GATE + 0.1, Math.PI * 2 - GATE - 0.1, 34), ...round(r1, y, Math.PI * 2 - GATE - 0.1, GATE + 0.1, 34)]
  people.walk(round(36.5, 0.15), 12); people.walk([...round(37.5, 0.15)].reverse(), 8)
  people.walk([[-9, 0.2, 60], [-9, 0.2, -20], [-24, 0.15, -60], [-9, 0.2, -20]], 7); people.walk([[9, 0.2, 40], [9, 0.2, -24], [26, 0.15, -64], [9, 0.2, -24], [9, 0.2, 100]], 8)
  people.walk([[-23, 0.15, 30], [-24, 0.15, -8], [-40, 0.15, -44], [-13, 0.15, -8], [-13, 0.15, 30]], 6); people.walk([[13, 0.15, 24], [13, 0.15, -30], [40, 0.15, -52], [23, 0.15, -30], [23, 0.15, 24]], 6)
  people.stand(-20, 0.15, -12, 1.9); people.stand(20.6, 0.15, -10.6, -1.9); people.stand(-13, 0.2, 2, 2.8, 5); people.stand(12, 0.2, -4, -2.6); people.stand(26, 0.15, -30, 0.4, 11); people.stand(-31, 0.15, -52, 0.2, 13)
  people.walk([on(64, 2.5, 0.2), on(66, 2.9, 0.2), on(66, 3.4, 0.2), on(64, 3.8, 0.2), on(56, 3.4, 0.2), on(56, 2.9, 0.2)], 9)
  yield
  // the first floor walks by its own stairs on the outside, and the second as well
  people.walk(there(104.5, 107, 19), 20); people.walk(there(117.5, 119.5, 38), 18); people.walk(there(128.4, 130.4, 57), 14)
  people.walk([[-96, 38, C + 1.4], [-20, 38, C + 1.4], [-14, 38, C + 12], [14, 38, C + 12], [20, 38, C + 1.4], [96, 38, C + 1.4], [96, 38, C - 1.4], [20, 38, C - 1.4], [14, 38, C - 13], [-14, 38, C - 13], [-20, 38, C - 1.4], [-96, 38, C - 1.4]], 12)
  // up one side, and down the other
  for (const k of [1, 2, 3]) for (let i = 0; i < 13; i++) { const a = GATE + 0.25 + (i / 12) * (Math.PI * 2 - GATE * 2 - 0.5); const { y, rail, wall } = FLOORS[k]; if (i % 3 === 0) { const [x, , z] = on(rail + 2, a, y); if (!opened(k, a, 0.08) && !(k === 1 && Math.abs(Math.abs(Math.atan2(x, z - C)) - rad(113)) < 0.24) && !(k === 2 && Math.abs(Math.abs(Math.atan2(x, z - C)) - rad(54)) < 0.24)) people.stand(x, y, z, a) } else { const [x, , z] = on(wall - 3, a, y); people.stand(x, y, z, a + Math.PI + (roll() - 0.5)) } }
  for (let i = 0; i < 26; i++) { const a = GATE + 0.12 + (i / 25) * (Math.PI * 2 - GATE * 2 - 0.24); if (hall(...([on(96, a)[0], on(96, a)[2]] as [number, number]))) continue; const [x, , z] = on(95 - roll() * 3, a); people.stand(x, 0.15, z, a + Math.PI + (roll() - 0.5) * 1.4) }
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.5; people.stand(...on(24.6, a, 0.15), a + 0.2) }
  for (const [x, z, f] of [[108, C - 22, 0], [124, C - 21.6, 0], [115, C - 1, 0], [123, C - 12, Math.PI], [130, C + 16, Math.PI]] as const) people.stand(x, 0.3, z, f, 5)
  spots.forEach(([dx, dz, t], i) => { const turn = Math.PI / 2 - (i > 3 && i < 6 ? -Math.PI : 0) - t; people.stand(dx + Math.sin(turn) * 5 + 2, 0.15, C + dz + Math.cos(turn) * 5 + 2.6, turn) })
  yield

  // overhead: whoever could not find a space, and an animal that somebody hung an ad on
  const cars = Array.from({ length: 6 }, (_, i) => { const j = i % 3; return posed(rides[j](BRIGHT[(i * 3 + 1) % 8], BRIGHT[(i * 5 + 4) % 8])) })
  const lanes = [loop([[-170, 96, -40], [-60, 112, 10], [70, 100, 6], [170, 116, -60], [190, 104, -200], [60, 120, -290], [-90, 108, -280], [-190, 118, -170]], 0.6), loop([[180, 150, 20], [40, 138, 70], [-130, 160, 30], [-240, 144, -120], [-150, 170, -320], [80, 150, -350], [240, 164, -200]], 0.6)]
  const flying = Array.from({ length: 22 }, (_, i) => ({ i: live.add(cars[i % 6]), way: lanes[i % 2], at: (i / 22) * lanes[i % 2].long }))
  const whale = live.add(posed(...[0, 1].map((m): Draw => (q) => {
    const [skin, belly] = ['#5f8fe0', '#d8ecff'].map(paint)
    q.add(new T.SphereGeometry(9, 20, 12).scale(1, 0.82, 2.2), skin, 60); q.add(new T.SphereGeometry(8.6, 18, 10).scale(0.94, 0.72, 2.1).translate(0, -1.6, -0.6), belly, 60)
    const w = m ? 5 : -4
    for (const k of [-1, 1]) { poly(q, [[k * 7, -2, -6], [k * 19, w, 1], [k * 17, w, 6], [k * 7, -2, 2]], skin); poly(q, [[0, 1 + w * 0.3, 17], [k * 11, 2 + w, 27], [k * 7, 2 + w, 30], [0, 1 + w * 0.4, 23]], skin); orb(q, k * 7.4, 0.6, -12.6, 1, WHITE, 8); orb(q, k * 7.9, 0.6, -13.2, 0.5, INK, 6) }
    for (let i = 0; i < 9; i++) orb(q, Math.cos(i * 2.4) * 5, 6.4 - Math.abs(Math.cos(i * 2.4)) * 1.6, -9 + i * 2.4, 0.9, GOLD, 6)
    for (const k of [-1, 1]) { bar(q, [k * 5, -5.6, -8], [k * 5, -12, -8], 0.24, INK); bar(q, [k * 5, -5.6, 10], [k * 5, -12, 10], 0.24, INK); poly(q, [[k * 5, -12, -13], [k * 5, -12, 15], [k * 5, -20, 15], [k * 5, -20, -13]], k > 0 ? PINK : GOLD); for (let j = 0; j < 6; j++) poly(q, [[k * 5.1, -13.4, -10 + j * 4], [k * 5.1, -13.4, -7.6 + j * 4], [k * 5.1, -18.6, -8 + j * 4 - (j % 2)], [k * 5.1, -18.6, -10.4 + j * 4 + (j % 3)]], INK, false) }
  }) as [Draw, Draw]))
  const slow = loop([[-150, 128, -30], [0, 118, -8], [150, 130, -50], [180, 140, -190], [20, 146, -270], [-170, 136, -200]], 0.7)
  s.turns.push((dt, t) => { for (const f of flying) { f.at += dt * 34; const o = f.way.at(f.at); live.set(f.i, o.x, o.y + Math.sin(t + f.i) * 1.4, o.z, o.yaw, 1, 0, o.pitch, Math.sin(t * 0.8 + f.i) * 0.14) } const o = slow.at(560 + t * 7); live.set(whale, o.x, o.y + Math.sin(t * 0.5) * 3, o.z, o.yaw, 1, 0.5 + 0.5 * Math.sin(t * 0.9), 0, Math.sin(t * 0.3) * 0.06) })

  const talk = ['Do you know where the bathroom is? In any universe?', 'I came for one thing. That was nine years ago', 'Nice planet you have. Shame about the reviews', 'My other self got the good parking spot', 'They closed the universe with the good pancakes', 'You look exactly like somebody who owes me a lamp', 'Do not feed the fountain. It remembers', 'We only have one gravity here, and we have to share it']
  const names: [string, Shape][] = [['Oolga', 'blob'], ['Brint', 'stilt'], ['Vex the Elder', 'horn'], ['Pim', 'block'], ['Dr. Mollusk', 'snail'], ['Quarv', 'tripod'], ['Two Steves', 'twins'], ['Nadeesh', 'jelly'], ['Harbl', 'boulder'], ['Ziz', 'spring'], ['Captain Lunch', 'bowl'], ['Moth', 'bird'], ['Ferrante', 'coat'], ['Gob', 'plant']]
  names.forEach(([name, shape], i) => { const [a, r] = [i * 0.449 + 0.2, 27 + (i % 3) * 3]; const [x, , z] = on(r + 26, a * 1.0); s.someone(name, shape, ['#8fd66a', '#ff9a6a', '#7ac8ff', '#d98bff', '#ffd05c', '#6adbb8', '#ff7a9a'][i % 7], ['#5a46a0', '#c0432f', '#2f7f9a', '#e0a52c'][i % 4], x, z, 12, [talk[i % talk.length], talk[(i * 3 + 1) % talk.length]]) })
  yield
  // and four who live upstairs
  const up: [string, Shape, number, number, number, string[]][] = [['The lost and the found', 'hood', 1, 2.6, 6, ['We have your umbrella. You never had an umbrella? Then it is a nice umbrella', 'Somebody handed in a door this morning. It was open']], ['Orla, who counts visitors', 'tower', 2, -2.2, 7, ['Four hundred and nine. You are four hundred and nine as well', 'I had to start again on Thursday. There was a flock']], ['Somebody’s ride home', 'convoy', 3, 2.2, 7, ['I said five minutes. They heard five of something else', 'Is that your saucer? It is in my dream']], ['The manager', 'crab', 3, 3.5, 8, ['A complaint? Lovely. Fourth floor. This is the third, or the fourth. Do you count from nothing?', 'I am not Zorbo. Nobody has met Zorbo. We get letters']]]
  for (const [name, shape, k, a, inn, lines] of up) { const [x, y, z] = on(FLOORS[k].rail + inn, a, FLOORS[k].y); s.someone(name, shape, BRIGHT[(k * 3 + inn) % 8], BRIGHT[k], x, z, 0, lines, a).alien.root.position.y = y }
  yield

  for (const p of [ground]) p.build(s.root, { shadow: false, dress: vivid(0.2) })
  yield
  for (const p of [east, west, back]) p.build(s.root, { dress: vivid(0.42), near: [60, 190] })
  yield
  court.build(s.root, { dress: vivid(0.36) }); far.build(s.root, { dress: vivid(0.3), strength: 0.6 }); shine.build(s.root, { lit: true })
  yield
  letter(s.root, signs)
  atDistance(s, live)
  yield
  large(s, 'plaza')
  yield* live.ready()
  live.build(); glad.build()
}
