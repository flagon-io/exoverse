/**
 * The rooms that the lab makes when somebody needs one: the dock, the greenhouse, Mother's room and the range. Each has a door in the wall of the hall that wasn't there the
 * day before. It opens by itself for whoever comes close, once it has been opened for the first time. Where they are and when they come is in rules/lab/labplan.ts.
 * All of them are black doors: melted glass that was pointed at nothing, and has made room instead. It has run out around the frame. One has no room behind it, but a seat.
 */
import * as T from 'three'
import { countdown, cropOf, cropParts, CROPS, fits, grown, INSIDE, middleOf, nextRipe, thirsty, WHOLE } from '@/rules/things/garden'
import { DOOR, type DoorId, hasDoor, hasSeat, HALL, inward, polar, type Room, type RoomId, ROOMS, SEAT, STATIONS, within } from '@/rules/lab/labplan'
import type { Item } from '@/rules/home/layout'
import { made } from '@/engine/paint/finishes'
import { garden } from '@/state/garden'
import { atShelf, bubble, jar, rises } from './motherjar'
import { annulus, drawParts, ease, noise, paint, rad, TAU, tube } from './labkit'
import { loaded } from '@/state/palette'
import { SHADES } from '@/rules/things/palette'
import type { Corner, Solid } from '@/engine/paint/solid'
import { drawStage, startSplash } from './splash'
import type { startSound } from '@/engine/sound/sound'
import { clock, deed, story } from '@/state/story'
import { bar, scrap, thing } from '@/scene/space/surface'
import { pick, type Stage } from '@/game/places/towns'
import { box, letter, Pile, say, type Sign } from '@/scene/kit/kit'

type Sound = ReturnType<typeof startSound>
const [CREAM, SAND, NAVY, DEEP, BRASS, STEEL, RED, INKY, TEAL, WARM, WHITE] = ['#efe2c8', '#dccbab', '#3a4478', '#262c52', '#e0a549', '#aeb9c9', '#d9503f', '#1d1a2e', '#3f9c9c', '#c98f5c', '#fff8ea'].map(paint)
const [ICE, GLOW] = ['#86ecff', '#ffd98a'].map(paint)
/** A room is drawn on its own plan: x to the left of whoever goes in, z into it from the wall of the hall, which is at 0. */
type Kit = { s: Stage; r: Room; root: T.Group; pile: Pile; glow: Pile; signs: Sign[]; sound: Sound; act: (x: number, z: number, far: number, hint: string | (() => string), what: () => void) => void; wall: (x: number, z: number, w: number, d: number, high: number, turn?: number) => void; at: (x: number, z: number) => { x: number; z: number } }
type Ticks = (dt: number, time: number, me: { x: number; z: number; in: boolean }) => void

/** Floor, walls and ceiling: a box, and what makes it something else than a box is up to each. */
function shell({ r, pile }: Kit, { floor, wall, low = wall, ceiling, ribs = 4 }: { floor: T.Color; wall: T.Color; low?: T.Color; ceiling: T.Color; ribs?: number }) {
  const [h, l, y] = [r.half, r.long, r.high]
  pile.put((q) => {
    q.flat([[-h, 0.5], [h, 0.5], [h, l], [-h, l]], () => 0.03, floor)
    for (const k of [-1, 1]) { q.side([k * h, 1], [k * h, l], [0, 0], [3.4, 3.4], low); q.side([k * h, 1], [k * h, l], [3.4, 3.4], [y - 2.4, y - 2.4], wall); box(q, k * (h - 0.12) - 0.12, 3.3, 1, 0.24, 0.35, l - 1, BRASS) }
    q.side([-h, l], [h, l], [0, 0], [3.4, 3.4], low); q.side([-h, l], [h, l], [3.4, 3.4], [y, y], wall)
    // the corner to the ceiling is cut off, all the way back
    for (const k of [-1, 1]) q.triangles(([[k * h, y - 2.4, 1], [k * h, y - 2.4, l], [k * (h - 2.4), y, l], [k * h, y - 2.4, 1], [k * (h - 2.4), y, l], [k * (h - 2.4), y, 1]] as Corner[]), wall)
    q.flat([[-h + 2.4, 1], [h - 2.4, 1], [h - 2.4, l], [-h + 2.4, l]], () => y, ceiling, true)
    // the side with the door in it
    for (const k of [-1, 1]) q.side([k * h, 1], [k * DOOR.half, 1], [0, 0], [y, y], wall)
    q.side([-DOOR.half, 1], [DOOR.half, 1], [DOOR.high, DOOR.high], [y, y], wall)
    for (let i = 0; i <= ribs; i++) { const z = 1.4 + ((l - 2) * i) / ribs; for (const k of [-1, 1]) { box(q, k * (h - 0.3) - 0.3, 0, z - 0.4, 0.6, y - 2.2, 0.8, CREAM); bar(q, [k * (h - 0.4), y - 2.6, z], [k * (h - 2.4), y - 0.4, z], 0.8, CREAM) } box(q, -h + 2.2, y - 0.7, z - 0.4, h * 2 - 4.4, 0.6, 0.8, CREAM) }
  })
}

// ---------- the dock ----------
function dock(k: Kit): Ticks {
  const { r, root, pile, glow, signs, sound, act, wall } = k
  shell(k, { floor: made('plates', '#a9afc4', { size: 2 }), wall: made('plates', '#c9cfdd', { size: 2 }), low: NAVY, ceiling: paint('#8a94b8') })
  const l = r.long
  pile.put((q) => {
    // the place for a ship, painted on the floor by somebody who was sure
    annulus(q, 6.1, 6.5, 0.06, BRASS, { n: 40 })
    q.flat([[-0.3, 0], [0.3, 0], [0.3, 0.01], [-0.3, 0.01]], () => 0, BRASS)
  }, 0, 0, 14)
  pile.put((q) => { for (let i = 0; i < 8; i++) if (i % 2) annulus(q, 6.7, 7.5, 0.05, RED, { n: 5, from: i * 45, to: i * 45 + 45 }); else annulus(q, 6.7, 7.5, 0.05, WHITE, { n: 5, from: i * 45, to: i * 45 + 45 }) }, 0, 0, 14)
  pile.put((q) => {
    // the big door at the back, shut, with teeth in the middle
    for (const e of [-1, 1]) { box(q, e * 4.6 - 4.5, 0.3, l - 0.9, 9, 12.6, 0.8, SAND); for (let i = 0; i < 6; i++) q.prism([[e * 0.1, l - 1], [e * 0.1 + (i % 2 ? 0.8 : -0.8) , l - 1], [e * 0.1, l - 0.8]], 1 + i * 2, 2.6 + i * 2, BRASS) ; q.add(new T.TorusGeometry(1.5, 0.28, 8, 28).translate(e * 4.8, 8.4, l - 1), BRASS, 80) }
    for (let i = 0; i < 18; i++) q.triangles([[-9 + i, 0.31, l - 0.95], [-8.5 + i, 0.31, l - 0.95], [-8 + i, 1.4, l - 0.95], [-9 + i, 0.31, l - 0.95], [-8 + i, 1.4, l - 0.95], [-8.5 + i, 1.4, l - 0.95]], i % 2 ? INKY : paint('#f4c542'))
    // tools on the wall, and a trolley with a cake tin on it
    box(q, -r.half + 0.05, 4.4, 5, 0.3, 4, 9, DEEP); for (let i = 0; i < 6; i++) { const z = 6 + i * 1.4; bar(q, [-r.half + 0.5, 7.6, z], [-r.half + 0.5, 5.4 + (i % 3) * 0.3, z], 0.16, STEEL); q.add(i % 2 ? new T.TorusGeometry(0.26, 0.09, 6, 12).rotateY(Math.PI / 2).translate(-r.half + 0.5, 7.8, z) : new T.BoxGeometry(0.24, 0.5, 0.8).translate(-r.half + 0.5, 7.8, z), [RED, BRASS, TEAL][i % 3], 40) }
    box(q, -10, 1.2, 16.2, 3, 0.2, 5, STEEL); box(q, -10, 2.8, 16.2, 3, 0.2, 5, STEEL); for (const x of [-9.8, -7.2]) for (const z of [16.4, 21]) { bar(q, [x, 0.4, z], [x, 3.4, z], 0.14, INKY); q.add(new T.CylinderGeometry(0.28, 0.28, 0.16, 10).rotateZ(Math.PI / 2).translate(x, 0.28, z), INKY, 40) }
    box(q, -9.6, 3, 17, 2.2, 0.9, 1.6, RED); q.add(new T.CylinderGeometry(0.6, 0.6, 0.6, 16).translate(-8.6, 3.3, 20), TEAL, 40); box(q, -9.6, 1.4, 17.6, 2.4, 1.1, 2.4, WARM)
    // hoses on a reel
    for (let i = 0; i < 3; i++) q.add(new T.TorusGeometry(1.2 - i * 0.1, 0.24, 8, 26).rotateY(Math.PI / 2).translate(r.half - 0.7 - i * 0.44, 6.4, 8), [paint('#f4c542'), RED, TEAL][i], 80)
    q.add(new T.CylinderGeometry(0.5, 0.5, 1.8, 14).rotateZ(Math.PI / 2).translate(r.half - 1, 6.4, 8), STEEL, 40)
    q.add(tube([[r.half - 1.6, 5.2, 8], [r.half - 2, 1.2, 8.6], [r.half - 3.4, 0.25, 10], [r.half - 5, 0.25, 11]], 0.22, 8), TEAL, 80)
    // a bell, since somebody might be out there
    box(q, r.half - 0.8, 4.2, 15.7, 0.6, 1.6, 1.4, NAVY); q.add(new T.SphereGeometry(0.72, 16, 8, 0, TAU, 0, Math.PI / 2).rotateZ(Math.PI / 2).translate(r.half - 0.8, 5, 16.4), BRASS, 40)
    // rails for the crane
    for (const x of [-6.4, 6.4]) box(q, x - 0.3, r.high - 1.6, 2, 0.6, 0.6, l - 3, NAVY)
  })
  glow.put((q) => { for (const x of [-9.4, 9.4]) box(q, x - 0.2, r.high - 3.4, 3, 0.4, 0.2, l - 6, GLOW, false); for (const e of [-1, 1]) q.add(new T.CircleGeometry(1.4, 24).rotateY(Math.PI).translate(e * 4.8, 8.4, l - 0.96), paint('#2a2350'), 180); for (let i = 0; i < 8; i++) { const [x, z] = polar(i * 45 + 22, 8); q.add(new T.SphereGeometry(0.2, 8, 6).translate(x, 0.1, z + 14), ICE, 90) } })
  signs.push({ text: 'SHIP GOES HERE', high: 1.5, ink: '#fff8ea', at: [0, 0.09, 14], lean: -Math.PI / 2, turn: Math.PI }, { text: 'LEAVE BY THIS DOOR ONCE', high: 1.1, ink: '#1d1a2e', under: '#f4c542', at: [0, 14.6, l - 0.9], turn: Math.PI }, { text: 'RING FOR SHIP', high: 0.6, ink: '#fff8ea', under: '#3a4478', at: [r.half - 0.28, 6.7, 16.4], turn: -Math.PI / 2 })
  // a crane with nothing on it, which practices
  const crane = new T.Group()
  crane.add(thing((q) => { box(q, -6.8, r.high - 1.2, -0.7, 13.6, 0.8, 1.4, paint('#f4c542')); for (const x of [-6.4, 6.4]) box(q, x - 0.6, r.high - 1.9, -0.9, 1.2, 1.4, 1.8, INKY) }))
  const claw = thing((q) => { bar(q, [0, 0, 0], [0, 5.4, 0], 0.16, INKY); q.add(new T.CylinderGeometry(0.7, 0.9, 0.7, 14).translate(0, 0, 0), RED, 40); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; q.add(tube([[Math.cos(a) * 0.5, -0.2, Math.sin(a) * 0.5], [Math.cos(a) * 1.4, -1, Math.sin(a) * 1.4], [Math.cos(a) * 0.5, -2.1, Math.sin(a) * 0.5]], 0.14, 6), STEEL, 80) } })
  crane.add(claw)
  root.add(crane)
  wall(-8.5, 18.7, 3.4, 5.4, 4)
  let rung = 0
  act(r.half - 2, 16.4, 5, 'E: ring for the ship', () => { rung = 2.4; sound.chime(false); k.s.later(1.6, () => say(pick(['Nobody comes. There is no ship yet, but it was a good ring', 'Something out there rings back. It is an echo, and it is late', 'The crane looks up. Then it remembers']))) })
  act(-8.5, 18.7, 5, 'A trolley, all ready', () => (sound.tock(0.4), say(pick(['Bolts, by size. Somebody was looking forward to this', 'A tin that says IN CASE OF SHIP. There are cookies in it', 'A manual for a ship of another make']))))
  return (dt, time) => {
    rung = Math.max(0, rung - dt)
    const go = 13 + Math.sin(time * 0.23) * 7
    crane.position.z = ease(crane.position.z, rung ? 18 : go, 0.8, dt)
    claw.position.set(Math.sin(time * 0.31) * 4, r.high - 6.6 + Math.sin(time * 0.5) * 1.2, 0)
    claw.rotation.set(Math.sin(time * 1.4) * 0.06, time * 0.3, 0)
  }
}

// ---------- the greenhouse ----------
const BED = { key: INSIDE.bed, w: 8, d: 4, z: 10, y: 2.4 } as const
function greenhouse(k: Kit): Ticks {
  const { r, root, pile, glow, signs, sound, act, wall } = k
  shell(k, { floor: made('tile', '#d6c7a8'), wall: paint('#bfe3e0'), low: made('brick', '#b8674a'), ceiling: paint('#a9d6e0'), ribs: 5 })
  const l = r.long
  pile.put((q) => {
    // the bed stands on legs, since nobody here likes to kneel
    const [w, d, y] = [BED.w, BED.d, BED.y]
    for (const e of [-1, 1]) { box(q, -w / 2 - 0.3, y - 1.1, BED.z + e * (d / 2 + 0.15) - 0.15, w + 0.6, 1.3, 0.3, WARM); box(q, e * (w / 2 + 0.15) - 0.15, y - 1.1, BED.z - d / 2, 0.3, 1.3, d, WARM); for (const f of [-1, 1]) box(q, e * (w / 2 - 0.2) - 0.25, 0, BED.z + f * (d / 2 - 0.3) - 0.25, 0.5, y - 1, 0.5, NAVY) }
    q.flat([[-w / 2, BED.z - d / 2], [w / 2, BED.z - d / 2], [w / 2, BED.z + d / 2], [-w / 2, BED.z + d / 2]], () => y, paint('#6d4a37'))
    for (let i = 1; i < 8; i++) q.line([-w / 2 + i, y + 0.03, BED.z - d / 2], [-w / 2 + i, y + 0.03, BED.z + d / 2])
    for (let i = 1; i < 4; i++) q.line([-w / 2, y + 0.03, BED.z - d / 2 + i], [w / 2, y + 0.03, BED.z - d / 2 + i])
    // a pipe with a rose on it for each corner, and a rail for the sun
    q.add(tube([[-w / 2 - 0.8, 0, BED.z], [-w / 2 - 0.8, 6.8, BED.z], [-w / 2 + 0.6, 8, BED.z], [w / 2 - 0.6, 8, BED.z]], 0.14, 8), BRASS, 80)
    for (const x of [-2.8, 0, 2.8]) q.add(new T.ConeGeometry(0.42, 0.5, 14).translate(x, 7.7, BED.z), BRASS, 40)
    // shelves along both sides, with pots that nobody has planted
    for (const e of [-1, 1]) for (const [n, y1] of [2.6, 5.2].entries()) {
      box(q, e * (r.half - 1.1) - 0.8, y1, 3, 1.6, 0.18, l - 5, WARM)
      for (let i = 0; i < 6; i++) { const [x, z] = [e * (r.half - 1.1), 4.2 + i * 2.2]; q.add(new T.CylinderGeometry(0.44, 0.32, 0.6, 14).translate(x, y1 + 0.48, z), [paint('#c8693f'), CREAM, TEAL][(i + n) % 3], 40); for (let j = 0; j < 7; j++) { const a = j * 0.9 + i; const h = 0.5 + ((i * 3 + j * 5 + n) % 5) * 0.16; q.add(new T.SphereGeometry(0.2, 7, 5).scale(0.6, 1.9, 0.35).translate(0, h, 0).rotateZ(0.55).rotateY(a).translate(x, y1 + 0.75, z), paint(['#5aa75c', '#7fc45f', '#3f8f6a'][(i + j) % 3]), 90) } }
    }
    // and what has come in by itself, from above
    for (let i = 0; i < 9; i++) { const [x, z] = [((i * 5.3) % (r.half * 1.6)) - r.half * 0.8, 3 + ((i * 4.7) % (l - 5))]; const n = 3 + (i % 3); for (let j = 0; j < n; j++) q.add(new T.SphereGeometry(0.26, 7, 5).scale(0.8, 1.2, 0.5).rotateY(j * 2).translate(x + Math.sin(j * 2.1) * 0.25, r.high - 0.8 - j * 0.55, z + Math.cos(j * 2.1) * 0.25), paint(j % 2 ? '#4f9e63' : '#76bb5d'), 90) }
    box(q, -r.half + 1.2, 0, l - 2.2, 4, 3, 1.6, NAVY); q.add(new T.CylinderGeometry(0.6, 0.7, 1.1, 16).translate(-r.half + 2.4, 3.5, l - 1.4), STEEL, 40); q.add(tube([[-r.half + 2.9, 3.4, l - 1.4], [-r.half + 3.8, 4.1, l - 1.4]], 0.1, 6), STEEL, 80)
  })
  // a sun of its own, on a rail
  glow.put((q) => { for (const x of [-3, 0, 3]) box(q, x - 1.1, r.high - 1.5, BED.z - 1.6, 2.2, 0.2, 3.2, paint('#ffe9ff'), false) })
  signs.push({ text: 'PLEASE DO TALK TO THEM', high: 0.75, ink: '#fff8ea', under: '#3f9c9c', at: [0, 9.6, l - 0.1], turn: Math.PI })
  signs.push({ text: 'ONE HOUR IN HERE IS TEN MINUTES OUT THERE', high: 0.4, ink: '#fff8ea', under: '#2b2140', at: [0, 8.5, l - 0.1], turn: Math.PI })
  wall(0, BED.z, BED.w + 0.8, BED.d + 0.6, 3)
  const plants = new T.Group()
  plants.position.set(0, BED.y, BED.z)
  root.add(plants)
  const squares = Array.from({ length: BED.w * BED.d }, (_, i) => i)
  const here = () => story().garden[BED.key] ?? {}
  let shown = ''
  const draw = () => {
    const [now, all] = [clock(), here()]
    // in tenths, or it would be drawn anew all the time
    const seen = JSON.stringify(Object.entries(all).map(([i, list]) => [i, list.map((o) => [o.c, o.q, Math.min(10, Math.floor(grown(o, now) * 10)), o.wet > now])]))
    if (seen === shown) return
    shown = seen
    for (const c of [...plants.children]) scrap(c)
    const pile = new Pile()
    for (const [i, list] of Object.entries(all)) {
      const [x, z] = middleOf(BED.w, BED.d, +i)
      for (const o of list) {
        const crop = cropOf(o.c)
        if (!crop) continue
        const g = Math.min(1, grown(o, now))
        if (o.wet > now) pile.put((q) => q.flat([[-0.46, -0.46], [0.46, -0.46], [0.46, 0.46], [-0.46, 0.46]], () => 0.02, paint('#4a3024')), x, 0, z)
        if (g < 0.1) pile.put((q) => { for (const e of [-0.2, 0.2]) q.add(new T.SphereGeometry(0.1, 7, 5).scale(1, 0.7, 0.6).translate(e, 0.12, 0), paint('#8fd05a'), 90) }, x, 0, z)
        else pile.put(drawParts(cropParts(crop, g >= 1, o.q)), x, 0, z, 0, [1, 0.35 + g * 0.65, 1])
      }
    }
    pile.build(plants)
  }
  const able = () => {
    const [now, all] = [clock(), here()]
    const list = squares.map((i) => all[i] ?? [])
    const ripe = squares.filter((i) => list[i].some((o) => grown(o, now) >= 1))
    const dry = squares.filter((i) => list[i].some((o) => thirsty(o, now)))
    const seed = cropOf(garden().seed) ?? CROPS[0]
    return { ripe, dry, seed, empty: squares.filter((i) => !list[i].length && fits([], seed, WHOLE)) }
  }
  act(0, BED.z - BED.d / 2 + 0.6, 7.5, () => {
    const { ripe, dry, seed, empty } = able()
    return ripe.length ? `E: pick what is ripe (${ripe.length})` : dry.length ? 'E: water them' : empty.length ? `E: sow a row of ${seed.name.toLowerCase()}` : `Everything grows. The first is ripe in ${countdown(nextRipe(Object.values(here()).flat(), clock()) ?? 0)}`
  }, () => {
    const { ripe, dry, seed, empty } = able()
    if (ripe.length) { const had = story().cash; const n = ripe.filter((square) => deed({ do: 'pick', bed: BED.key, square })).length; sound.coin(); return n ? say(`Picked. A handful for the kitchen${story().cash > had ? `, and $${story().cash - had} for the rest` : ''}`) : undefined }
    if (dry.length) return deed({ do: 'water', bed: BED.key, squares: dry }) ? sound.pour() : undefined
    const n = empty.slice(0, BED.w).filter((square) => deed({ do: 'sow', bed: BED.key, square, crop: seed.letter, q: WHOLE })).length
    if (!n) return say(empty.length ? 'That is all one person can look after' : 'There is something in every square. Now it is their turn')
    sound.step(false, false)
    say(`${n} squares of ${seed.name.toLowerCase()}. They would like a drink`)
  })
  let look = 0
  return (dt) => { if ((look -= dt) < 0) { look = 0.7; draw() } }
}

// ---------- Mother ----------
function mother(k: Kit, items: readonly Item[]): Ticks {
  const { s, r, pile, glow, signs, sound, act } = k
  shell(k, { floor: made('planks', '#a9744c'), wall: paint('#7a6a9c'), low: paint('#54487a'), ceiling: paint('#3c3560'), ribs: 2 })
  pile.put((q) => {
    // a rug, a chair, and a record player: somebody sits here a lot
    q.flat(Array.from({ length: 32 }, (_, i): [number, number] => [Math.cos((i / 32) * TAU) * 3.4, 5.4 + Math.sin((i / 32) * TAU) * 2.7]), () => 0.06, RED)
    q.flat(Array.from({ length: 32 }, (_, i): [number, number] => [Math.cos((i / 32) * TAU) * 2.7, 5.4 + Math.sin((i / 32) * TAU) * 2.1]), () => 0.075, paint('#f0b07a'))
    box(q, -5.6, 0, 3, 1.8, 2.4, 1.8, WARM); q.add(new T.CylinderGeometry(0.75, 0.75, 0.12, 24).translate(-4.7, 2.5, 3.9), INKY, 40); q.add(new T.CylinderGeometry(0.22, 0.22, 0.14, 14).translate(-4.7, 2.52, 3.9), RED, 40)
    q.add(new T.LatheGeometry([[0.12, 0], [0.2, 0.7], [0.55, 1.3], [1.25, 1.7]].map(([u, v]) => new T.Vector2(u, v)), 20).rotateX(0.7).rotateY(0.8).translate(-5, 3.2, 3.6), BRASS, 40)
  })
  glow.put((q) => { for (let i = 0; i < 22; i++) q.add(new T.OctahedronGeometry(0.09 + (i % 3) * 0.04).translate(((i * 3.7) % 11) - 5.5, 7.4 + ((i * 1.9) % 3), 1.6 + ((i * 2.3) % (r.long - 2.4))), GLOW, 180) })
  signs.push({ text: 'She can hear you', high: 0.55, ink: '#fff8ea', hand: true, at: [0, 9.4, r.long - 0.1], turn: Math.PI })
  const shelf = items.find((i) => i.key === STATIONS.jar)
  const her = new T.Group()
  let ate: string | null = null
  const air = Array.from({ length: 5 }, () => thing(bubble))
  if (shelf) { s.root.add(her); const a = rad(-shelf.turn); her.position.set(shelf.x + Math.sin(a) * 0.1, shelf.y + 3.2, shelf.z + Math.cos(a) * 0.1); her.rotation.y = a; her.scale.setScalar(0.82) }
  const ask = atShelf(sound)
  if (shelf) {
    const a = rad(-shelf.turn)
    s.act(shelf.x + Math.sin(a) * 1.4, shelf.z + Math.cos(a) * 1.4, 5.6, () => { const h = ask.hint(); return h ? `${h.say}: ${h.hint.replace(/, Z .*$/, '')}` : 'A shelf with a lamp, and nobody on it' }, () => { if (!ask.key('KeyE')) say('The lamp is on. It is waiting for somebody') })
  }
  act(-4.4, 4.4, 4, 'E: put a record on', () => (sound.purr(), say(pick(['Something slow. One of the bubbles keeps time', 'She likes the B side', 'It has a scratch in it. She has learned that by heart']))))
  return (_, time) => {
    const m = story().mother
    her.visible = m.here
    if (m.here && ate !== m.ate) { ate = m.ate; for (const c of [...her.children]) if (!air.includes(c as T.Group)) scrap(c); const o = thing(jar(ate)); o.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true }); her.add(o, ...air) }
    air.forEach((b, i) => { b.visible = !!m.ate; const o = rises(i, time); b.position.set(...o.at); b.scale.setScalar(o.size) })
  }
}

// ---------- the range ----------
function range(k: Kit): Ticks {
  const { s, r, root, pile, glow, signs, sound, act, wall, at } = k
  shell(k, { floor: made('planks', '#8f7f9c', { size: 2 }), wall: made('plates', '#5a669c', { size: 2 }), low: DEEP, ceiling: paint('#2d3560'), ribs: 7 })
  const l = r.long
  pile.put((q) => {
    // a counter to lean on, and mattresses at the far end
    box(q, -r.half + 0.6, 0, 7, r.half * 2 - 5.6, 3, 1.4, WARM); box(q, -r.half + 0.5, 3, 6.9, r.half * 2 - 5.4, 0.25, 1.6, BRASS)
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) q.add(new T.BoxGeometry(2.5, 5, 0.9, 1, 1, 1).translate(-5.2 + i * 2.6, 2.7 + j * 5.2, l - 0.7), (i + j) % 2 ? paint('#c8b0d4') : paint('#e4c9a8'), 40)
    drawStage(q)
    for (const z of [16, 25, 34]) { q.flat([[-r.half + 0.7, z - 0.12], [r.half - 0.7, z - 0.12], [r.half - 0.7, z + 0.12], [-r.half + 0.7, z + 0.12]], () => 0.05, BRASS); box(q, -r.half + 0.8, 0.1, z - 1, r.half * 2 - 1.6, 0.3, 0.4, STEEL) }
  })
  glow.put((q) => { for (const e of [-1, 1]) for (let i = 0; i < 4; i++) box(q, e * (r.half - 0.7) - 0.1, 8.6, 5 + i * 10, 0.2, 0.4, 6, i % 2 ? ICE : GLOW, false) })
  signs.push({ text: 'AIM AT THE END THAT GRINS', high: 0.9, ink: '#1d1a2e', under: '#f4c542', at: [0, 11.4, 9], turn: Math.PI })
  wall(-2.2, 7.7, r.half * 2 - 5.6, 1.6, 3.3)
  const splash = startSplash({ root, pile, sound, say, at })
  s.own.over = splash.stop
  wall(0, 12.4, 12, 4.8, 2.1)
  act(-2.6, 4.6, 3.6, () => { const l = loaded(); return l ? `Your gun is loaded with ${SHADES[l.id].name.toLowerCase()}. Aim at the five on the stage` : 'Five things on a stage. Fill your gun at the taps next to the ring, and aim at them' }, () => say(pick(['The duck has seen things', 'They stand there as if nothing had ever happened', 'The gnome is not afraid. He should be'])))
  // five that come up one after the other, on rails, and one that is a little too fast
  const all = Array.from({ length: 5 }, (_, i) => {
    const o = new T.Group()
    const size = [1.5, 1.3, 1.5, 1.1, 0.8][i]
    o.add(thing((q) => {
      for (const [n, [f, c]] of ([[1, RED], [0.74, WHITE], [0.48, RED], [0.22, paint('#f4c542')]] as const).entries()) q.add(new T.CylinderGeometry(size * f, size * f, 0.12, 24).rotateX(Math.PI / 2).translate(0, 0, -0.06 * n), c, 40)
      bar(q, [0, -size, 0.1], [0, -size - 1.6, 0.1], 0.18, STEEL)
      // it grins
      q.add(tube([[-size * 0.42, -size * 0.36, -0.26], [0, -size * 0.62, -0.26], [size * 0.42, -size * 0.36, -0.26]], 0.05, 6), INKY, 180)
      for (const e of [-1, 1]) q.add(new T.SphereGeometry(size * 0.11, 8, 6).translate(e * size * 0.3, size * 0.32, -0.26), INKY, 90)
    }))
    root.add(o)
    return { o, size, z: [16, 25, 25, 34, 34][i], base: [-2.5, 2.6, -3, 1.5, -1][i], down: 0, x: 0, y: 0, speed: [0.5, 0.7, -0.6, 0.9, 1.9][i] }
  })
  let [score, best, left] = [0, 0, 0]
  act(r.half - 2.4, 6, 4, () => (left > 0 ? `${Math.ceil(left)} s, and ${score} so far` : `E: start${best ? `. Your best is ${best}` : ''}. Half a minute, and they grin`), () => { if (left > 0) return; [score, left] = [0, 30]; sound.beep(true); say('Go') })
  s.shots.push((p, d, most) => {
    let met: { far: number; t: (typeof all)[number] } | null = null
    for (const t of all) {
      if (t.down > 0) continue
      const c = at(t.x, t.z)
      const v = [c.x - p[0], t.y - p[1], c.z - p[2]]
      const far = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]
      if (far < 0 || far > most || (met && far > met.far)) continue
      if (Math.hypot(p[0] + d[0] * far - c.x, p[1] + d[1] * far - t.y, p[2] + d[2] * far - c.z) < t.size + 0.15) met = { far, t }
    }
    if (!met) return null
    const { far, t } = met
    return { far, hit: () => { t.down = 1.8; score++; sound.clang(3 + t.size * 3); if (left <= 0) say(pick(['It falls over, and is happy about it', 'Right on the grin'])); return 'weak' } }
  })
  return (dt, time) => {
    splash.tick(dt, time)
    if (left > 0 && (left -= dt) <= 0) { best = Math.max(best, score); sound.chime(true); say(`${score}. ${score > 14 ? 'They will talk about this' : score > 6 ? 'They are impressed, and lie down' : 'They have seen worse. Once'}`) }
    for (const t of all) {
      t.down = Math.max(0, t.down - dt)
      t.x = t.base + Math.sin(time * t.speed) * (left > 0 ? 2.6 : 1.2)
      const up = t.down > 0 ? 0 : 1
      t.o.rotation.x = ease(t.o.rotation.x, up ? 0 : 1.5, 9, dt)
      t.y = 4.4 + (t.z - 16) * 0.05
      t.o.position.set(Math.max(-5, Math.min(5, t.x)), t.y - (1 - up) * 1.4, t.z)
      t.x = t.o.position.x
    }
  }
}
const MAKE: Record<RoomId, (k: Kit, items: readonly Item[]) => Ticks> = { dock, greenhouse, mother, range }

// ---------- their doors ----------
const LEAF = DOOR.half - 0.1
const [VOID, SHEEN] = ['#0b0a12', '#3d3760'].map(paint)
/** The frame, and what has run out of it: black, in lumps, and long dry. */
function frame(q: Solid) {
  for (const k of [-1, 1]) { box(q, k * (DOOR.half + 0.45) - 0.55, 0, -1.3, 1.1, DOOR.high + 0.5, 2.6, CREAM); box(q, k * (DOOR.half + 0.45) - 0.75, 0, -1.5, 1.5, 0.9, 3, BRASS) }
  box(q, -DOOR.half - 1, DOOR.high, -1.3, DOOR.half * 2 + 2, 1, 2.6, CREAM); box(q, -DOOR.half - 1.2, DOOR.high + 1, -1.5, DOOR.half * 2 + 2.4, 0.3, 3, BRASS)
  q.flat([[-DOOR.half, -2], [DOOR.half, -2], [DOOR.half, 1.6], [-DOOR.half, 1.6]], () => 0.05, BRASS)
  for (const k of [-1, 1]) box(q, k * DOOR.half - 0.2, 0.05, -1.58, 0.4, DOOR.high, 1.1, VOID)
  box(q, -DOOR.half, DOOR.high - 0.25, -1.5, DOOR.half * 2, 0.4, 1.1, VOID)
  const lump = (x: number, y: number, r: number, long: number, n: number) => {
    q.add(new T.SphereGeometry(r, 10, 8).scale(1, long, 0.6).translate(x, y, -1.5), VOID, 90)
    if (n % 3 === 0) q.add(new T.SphereGeometry(r * 0.26, 8, 6).scale(1, long, 0.5).translate(x - r * 0.3, y + r * long * 0.35, -1.5 - r * 0.5), SHEEN, 90)
  }
  for (const k of [-1, 1]) for (let i = 0; i < 11; i++) { const n = i * 2 + (k > 0 ? 1 : 0); lump(k * (DOOR.half + 0.06 + noise(n) * 0.24), 0.5 + i * 0.88, 0.3 + noise(n + 40) * 0.24, 1.1 + noise(n + 80) * 0.9, n) }
  // from the top it hangs down, and leaves the sign alone
  for (let i = 0; i < 9; i++) { const [r, long] = [0.26 + noise(i + 140) * 0.16, 1.2 + noise(i + 160) * 1.6]; lump(-DOOR.half + 0.4 + i * ((DOOR.half * 2 - 0.8) / 8), DOOR.high + 0.1 - r * long, r, long, i) }
}
/** All that is black in it: a sheet from side to side. It hangs from its own top. */
const veil = (z: number) => thing((q) => box(q, -DOOR.half, -DOOR.high, z, DOOR.half * 2, DOOR.high, 0.12, VOID))
/** Where a door is, on its own plan: z goes into the wall. */
function stand(s: Stage, at: number) {
  const root = new T.Group()
  const [x, z] = polar(at, HALL.r)
  root.position.set(x, 0, z)
  root.rotation.y = rad(-inward(at)) + Math.PI
  s.root.add(root)
  return root
}
/** What it says over a door, in the hall. */
const plate = (text: string): Sign => ({ text, high: 0.72, ink: '#fff8ea', under: '#3a4478', at: [0, DOOR.high + 0.52, -1.4], turn: Math.PI })
/** The one without a room. Until it has opened there is only a wall in its frame; then it is black, from the middle outwards, and one can walk into it. */
function startSeat(s: Stage, met: boolean, enter: () => void) {
  const root = stand(s, SEAT.at)
  new Pile().put(frame).build(root)
  const sheet = veil(-1)
  const middle = new T.Group().add(sheet)
  sheet.position.y = DOOR.high / 2
  middle.position.y = DOOR.high / 2
  root.add(middle)
  root.traverse((c) => { if (c instanceof T.Mesh) c.receiveShadow = true })
  const it = { root, bolt: !met }
  let [k, away] = [met ? 1 : 0, false]
  const [x, z] = polar(SEAT.at, HALL.r - 3)
  s.act(x, z, 0, 'E: go in. Nobody is in favor of it', enter, 0)
  const act = s.acts[s.acts.length - 1]
  return {
    root,
    unlock: () => { const was = it.bolt; it.bolt = false; return was },
    tick(dt: number) {
      k = ease(k, it.bolt ? 0 : 1, 2.4, dt)
      middle.scale.set(Math.max(0.001, k), Math.max(0.001, k), 1)
      middle.visible = k > 0.01
      act.r = k > 0.9 ? 5.5 : 0
      const p = root.worldToLocal(new T.Vector3(s.me.x, 0, s.me.z))
      // whoever has just come out of it has to have been a few steps away
      if (Math.hypot(p.x, p.z) > 6) away = true
      else if (away && k > 0.9 && Math.abs(p.x) < DOOR.half - 0.4 && p.z > -2.7) enter()
    },
  }
}
function leaf(q: Solid, k: -1 | 1) {
  const [w, h] = [LEAF, DOOR.high - 0.1]
  box(q, k > 0 ? 0 : -w, 0.05, -0.2, w, h, 0.4, NAVY)
  for (const [y, e] of [[0.6, 3.4], [4.6, 3.9]] as const) box(q, k > 0 ? 0.4 : -w + 0.4, y, -0.28, w - 0.8, e, 0.56, paint('#5362a0'))
  // half of a round thing in the middle, that comes apart
  q.add(new T.CylinderGeometry(1.15, 1.15, 0.7, 24, 1, false, k > 0 ? 0 : Math.PI, Math.PI).rotateX(Math.PI / 2).translate(0, 4.9, 0), BRASS, 40)
}
export function* startRooms(s: Stage, items: readonly Item[], sound: Sound, met: (id: DoorId) => boolean, /** Into the one with a seat behind it. */ enter: () => void) {
  const rooms: { r: Room; k: number; to: number; leaves: T.Group[]; black: T.Group; tick: Ticks; bolt: boolean; root: T.Group }[] = []
  const signs: Sign[] = []
  /** The letters of all of them go on one sheet, so they are placed in the hall. */
  const hang = (root: T.Group, all: Sign[]) => { const face = root.rotation.y; for (const o of all) { const v = new T.Vector3(...o.at).applyAxisAngle(new T.Vector3(0, 1, 0), face).add(root.position); signs.push({ ...o, at: v.toArray(), turn: (o.turn ?? 0) + face }) } }
  for (const r of ROOMS) {
    if (!hasDoor(story(), r.id)) continue
    const root = stand(s, r.at)
    const at = (u: number, v: number) => { const p = within(r, -u, v); return { x: p[0], z: p[1] } }
    const [pile, glow, own] = [new Pile(), new Pile(), [] as Sign[]]
    const kit: Kit = {
      s, r, root, pile, glow, signs: own, sound, at,
      act: (u, v, far, hint, what) => { const p = at(u, v); s.act(p.x, p.z, far, hint, what, 0) },
      wall: (u, v, w, d, high, turn = 0) => { const p = at(u, v); s.wall(p.x, p.z, w, d, high, inward(r.at) + turn) },
    }
    const tick = MAKE[r.id](kit, items)
    pile.put(frame)
    pile.build(root)
    glow.build(root, { lit: true })
    root.traverse((c) => { if (c instanceof T.Mesh) c.receiveShadow = true })
    const leaves = ([-1, 1] as const).map((k) => { const o = thing((q) => leaf(q, k)); root.add(o); return o })
    // behind them it is black for a moment, and then that draws itself up
    const black = veil(0.36)
    black.position.y = DOOR.high
    root.add(black)
    hang(root, [...own, plate(r.sign)])
    const it = { r, k: 0, to: 0, leaves, black, tick, bolt: !met(r.id), root }
    rooms.push(it)
    yield
  }
  const seat = hasSeat(story()) ? startSeat(s, met(SEAT.id), enter) : null
  if (seat) hang(seat.root, [plate(SEAT.sign)])
  if (signs.length) letter(s.root, signs)
  /** One lamp for all of the rooms, which is in the one that one is in: more of them would cost everywhere. */
  const light = new T.PointLight('#fff0d8', 0, 60, 0.35)
  s.root.add(light)
  return {
    list: rooms,
    /** Those that one can walk into right now. */
    open: () => rooms.filter((o) => o.k > 0.6).map((o) => o.r.id),
    unlock: (id: DoorId) => { if (id === SEAT.id) return void (seat?.unlock() && sound.purr()); const o = rooms.find((q) => q.r.id === id); if (o?.bolt) { o.bolt = false; sound.garage() } },
    tick(dt: number, time: number, awake: number) {
      seat?.tick(dt)
      let inside: (typeof rooms)[number] | null = null
      for (const o of rooms) {
        const [x, z] = polar(o.r.at, HALL.r)
        const d = Math.hypot(s.me.x - x, s.me.z - z)
        const p = o.root.worldToLocal(new T.Vector3(s.me.x, 0, s.me.z))
        const within_ = p.z > -1 && Math.abs(p.x) < o.r.half + 1 && p.z < o.r.long + 1
        const was = o.to
        o.to = !o.bolt && awake > 0.5 && (d < 10 || within_) ? 1 : 0
        if (o.to !== was ) sound.door()
        o.k = ease(o.k, o.to, 5, dt)
        o.leaves.forEach((l, i) => { l.position.x = (i ? 1 : -1) * o.k * (LEAF - 0.25); l.scale.x = 1 - o.k * 0.02 })
        o.black.scale.y = Math.max(0.001, 1 - Math.max(0, o.k - 0.35) / 0.6)
        o.black.visible = o.k < 0.94
        if (within_) inside = o
        // nobody sees what is behind a door that is shut
        if (o.k > 0.02 || within_) o.tick(dt, time, { x: p.x, z: p.z, in: within_ })
      }
      const from = inside ?? rooms.toSorted((a, b) => b.k - a.k)[0]
      if (from) { const [x, z] = within(from.r, 0, from.r.long * 0.5); light.position.set(x, from.r.high - 2.5, z); light.intensity = ease(light.intensity, from.k > 0.05 ? Math.PI * 0.7 : 0, 6, dt) }
    },
  }
}
