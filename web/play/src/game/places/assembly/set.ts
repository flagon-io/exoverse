/**
 * The evening in Antarctica, as one plays it: nine people, a hall that comes in crates, a table that nobody can put up alone, a penguin, and
 * a chair too many. Where everything goes is in rules/places/hall.ts, what is said in rules/story/assembly.ts, and how it is drawn in parts.ts, nine.ts and
 * site.ts. What has been done is read off the story, so whoever comes back finds the room the way it was left.
 */
import * as T from 'three'
import { against, ASIDES, BENCH, BENCH_ASKS, BOARD, BUILD, chairs, CHANNELS, DELEGATES, fits, NOES, type Pick3, PROMISE, seated, SIGN, SIGNING, TOGETHER, TOO_EARLY, TWELVE } from '@/rules/story/assembly'
import { ARRIVE, CRATES, COUNT, DECK, doorOf, DRIFT, EMPTY, gapAt, type Gaps, GIVEN, goesInto, HOME, laid, lies, nextTo, NONE, onThree, penguinAt, placeAt, type Places, ROUND, route, slides, SNOWS, SPOTS, standing, TABLE, type Wall, WALLS, wallSolids, WIDE, wind } from '@/rules/places/hall'
import { turned } from '@/rules/home/house'
import { smudge } from '@/rules/places/cave'
import { PLAIN } from '@/rules/people/looks'
import type { Point } from '@/rules/home/plan'
import { open as underWay, past, stepOf, wants } from '@/rules/story/story'
import { addGround, type Bare, dropLot, moveLot } from '@/rules/play/walk'
import { GUS } from '@/scene/people/cast'
import { daylight, hourHere } from '@/scene/light/daylight'
import { note, setHud } from '@/state/game'
import { platter } from '@/game/hands/holding'
import { type Here, lamplit, type Set, warmth } from '@/game/work/hunt'
import { still } from '@/scene/earth/land'
import { me as myself } from '@/state/me'
import { buildPerson, type Person } from '@/scene/people/person'
import { load, save } from '@/engine/base/storage'
import { ask, did, speak, story } from '@/state/story'
import { bar, scrap, thing } from '@/scene/space/surface'
import { toSameRoom } from '@/game/places/bureaus'
import { lit } from '@/game/places/towns'
import { Pile } from '@/scene/kit/kit'
import { timeOf } from '@/game/moments'
import { closeTo, COMES, comesTo, gloveAt, SECONDS as FILM, SPEAKS } from '@/rules/story/channeltwelve'
import { cue } from './cue'
import { NINE } from './nine'
import { aurora, booth, box, cable, cup, fire, folding, GLOW, heater, headset, kettle, lampOnTable, paint, pebble, penguin, piece, roof, screw, sheet, shovel, sled, snowball, stove, wall, weld } from './parts'
import { covered, curtain, SHIPS, ships } from './parked'
import { EDGE, floorOf, PALE, PINE, RUST } from './site'
import { CARD, tally, wordBoard } from './wordboard'

const { sin, cos, PI, min, max, hypot, atan2, floor, exp, abs } = Math
const ease = (k: number) => { k = max(0, min(1, k)); return k * k * (3 - 2 * k) }
const toward = (now: number, to: number, by: number) => now + Math.sign(to - now) * min(abs(to - now), by)
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
/** The steps of the quest, in their order. */
const [BUILDS, PLACES, PUSHES, WAITS, UNFOLDS, WORDS, LIGHTS, DIALS, BENCHES, SIGNS, OVER] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
/** Where they stand before there is a room. */
const OUTSIDE: Record<string, Point> = { washington: [9, 25], maros: [16, 31], tokyo: [3, 21.5], andes: [-7, 26], london: [12.4, 21], giza: [21, 33], uruk: [0, 30], line: [-2.4, 35.5], alexandria: [-11, 22] }
/** Who stands where in the circle, so that nobody is next to the one they fit with. */
const RING = (i: number) => { const a = (((i * 4 + 2) % 9) * 40 + 20) * (PI / 180); return { x: sin(a) * 9.2, z: cos(a) * 9.2 } }
const TOP = TABLE.high + 0.14
const BEAT = 1
/** What a chair of theirs is as high as. */
const SEAT = 1.72
const facing = (x: number, z: number, to: readonly number[]) => atan2(-(to[0] - x), -(to[1] - z))
const MID: Point = [0, 0]
/** Which way the chair that is left over stands: between two of theirs, and the minutes lie in front of it. */
const EMPTY_SEAT = atan2(SPOTS.left[0], SPOTS.left[1])
/** The one for waiting on: one's place is in front of it. */
const CRATE = CRATES.find((c) => c[0] === 21.6)!
type Actor = { id: string; name: string; p: Person; tall: number; x: number; z: number; yaw: number; way: Point[]; to: string; sits: number; talks: number; said: number }
type Goal = { x: number; z: number; yaw: number | null; sits: boolean; /** Whoever talks to them stands somewhere else than it seems. */ stays?: boolean }
type Pose = { at: T.Vector3; q: T.Quaternion }
let made = 0

/** Where the gate under the sheet stands. */
const SHEETED: Point = [-30, 24]

export function assemblySet(): Set {
  const id = `hall ${++made}`
  const root = new T.Group()
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const looks = myself()?.looks ?? PLAIN
  const add = <O extends T.Object3D>(o: O, x = 0, y = 0, z = 0, turn = 0) => { o.position.set(x, y, z); o.rotation.y = turn; root.add(o); return o }
  /** How something is turned that has its front to +z, and looks at the table. */
  const inward = ([x, z]: readonly number[]) => atan2(-x, -z)

  /** What never moves. */
  const fixed: T.Object3D[] = []
  const fix = <O extends T.Object3D>(o: O) => { fixed.push(o); return o }

  // ---------- the room
  fix(add(thing(floorOf)))
  const walls = Object.fromEntries(WALLS.map((w) => [w, add(wall(w))])) as Record<Wall, T.Group>
  const canopy = roof()
  add(canopy.root)
  const coat = thing((s) => { s.add(new T.CylinderGeometry(0.9, 1.7, 3.4, 12).scale(1, 1, 0.24).translate(0, 5, 0), paint('#4a5a78'), 40); for (const e of [-1, 1]) bar(s, [e * 0.9, 6.3, 0], [e * 2.3, 6.1, 0], 0.7, paint('#4a5a78')); bar(s, [-2.5, 6.75, 0], [2.5, 6.75, 0], 0.14, paint(PINE)) })
  coat.position.z = -0.6
  walls.wall2.add(coat)
  const heat = heater()
  add(heat.root, SPOTS.heater[0], DECK, SPOTS.heater[1], inward(SPOTS.heater))
  const [wire, wire2] = [cable(), cable()]
  root.add(wire.root, wire2.root)
  const oven = add(stove(), SPOTS.stove[0], DECK, SPOTS.stove[1], inward(SPOTS.stove))
  const glow = add(fire(), SPOTS.stove[0], DECK, SPOTS.stove[1], oven.rotation.y)
  const pot = add(kettle())
  const steam = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), still(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false })), 7)
  steam.frustumCulled = false
  root.add(steam)
  const cups = fix(add(thing((s) => { box(s, 0, 0, 0, 2.6, 2.4, 1.6, PINE); box(s, 0, 2.4, 0, 2.8, 0.14, 1.8, PALE) }), -3.2, DECK, -10.6, 0.3))
  for (let i = 0; i < 9; i++) { const o = cup([RUST, '#e8b23a', '#2f8f8c'][i % 3]); o.position.set(-0.96 + (i % 5) * 0.48, 2.54, i < 5 ? -0.3 : 0.32); cups.add(o) }
  fix(add(snowball(), SPOTS.heap[0], 0.2, SPOTS.heap[1])).scale.setScalar(3)
  fix(add(shovel(), 5, 0.5, 26)).rotation.set(0.16, 0.5, -0.12)

  // ---------- the table
  const pieces = DELEGATES.map((_, i) => { const o = piece(i); o.root.rotation.order = 'YXZ'; root.add(o.root); return o })
  const hub = add(thing((s) => s.prism(Array.from({ length: 24 }, (_, i): Point => [sin((i / 24) * PI * 2) * 1.12, cos((i / 24) * PI * 2) * 1.12]), -0.26, -0.13, paint(PALE), paint(PINE))), 0, TABLE.high)
  const lamp = lampOnTable()
  hub.add(lamp.body, lamp.light)
  lamp.body.position.y = lamp.light.position.y = -0.12
  const pile = new T.Group()
  const originals = sheet(3.5, 2.3)
  originals.mesh.rotation.x = -PI / 2 + 0.62
  pile.add(originals.mesh)
  add(pile, 0, TABLE.high + 1.55)
  const flying = DELEGATES.map((_, i) => { const m = new T.Mesh(new T.PlaneGeometry(1.7, 1.2), still(new T.MeshBasicMaterial({ color: ['#fff3dc', '#ecd9b0', '#f6e6c6'][i % 3], side: T.DoubleSide }))); root.add(m); return m })
  const minutes = sheet(2, 1.5)
  minutes.mesh.rotation.x = -PI / 2
  const paper = add(new T.Group().add(minutes.mesh))
  const seats = Array.from({ length: 18 }, (_, i) => { const c = folding([RUST, '#2f8f8c', '#e8b23a'][i % 3]); root.add(c.root); return c })
  const spare = folding('#4a6fb5')
  const leftover = add(new T.Group().add(spare.root), SPOTS.left[0], DECK, SPOTS.left[1], 0.9)

  // ---------- the board, on the back of the instructions
  const [bx, bz] = SPOTS.board
  const written = wordBoard()
  const easel = add(written.root, bx, DECK, bz, inward(SPOTS.board))
  // ---------- the instructions
  const [sx, sz] = SPOTS.sheet
  fix(add(thing((s) => { bar(s, [0, 0, 0], [0, 4.4, 0], 0.24, paint(PINE)); box(s, 0, 3.2, 0.1, 3.4, 2.5, 0.12, PALE) }), sx, 0, sz, 0.1))
  const guide = sheet(3, 2.2, 768)
  const pinned = add(new T.Group().add(guide.mesh), sx + 0.02, 4.45, sz + 0.2, 0.1)

  // ---------- Hark, and Gus
  const box_ = booth()
  const [hx, hz] = SPOTS.hark
  const harkTurn = facing(hx, hz, MID)
  /** Where the eyes are in channel twelve, when they are close to the glass. */
  const eye = closeTo({ glove: [hx - sin(harkTurn) * 1.74 + cos(harkTurn) * 0.95, 0, hz - cos(harkTurn) * 1.74 - sin(harkTurn) * 0.95], table: [0, 0, 0] })
  const stopsAt = (r: number, door: number): Point => (r < WIDE ? comesTo([eye[0], eye[2]], door) : [sin(door) * r, cos(door) * r])
  add(box_.root, hx, DECK, hz, harkTurn)
  const phones = headset()
  root.add(phones.root)
  const sledge = add(sled(), SPOTS.sled[0], 0.1, SPOTS.sled[1], 0.9)
  // on the last evening everybody has come by ship, and the Office has brought its gate
  const parked = add(new T.Group())
  new Pile().put(ships()).build(parked)
  const gate_ = add(covered(), SHEETED[0], 0.05, SHEETED[1], facing(SHEETED[0], SHEETED[1], ARRIVE.land) + PI)
  const drape = add(curtain())
  const person = (key: string, name: string, role: Parameters<typeof buildPerson>[1], tall: number): Actor => { const p = buildPerson('#fff6e2', role, undefined, undefined, { thrifty: true }); root.add(p.root); return { id: key, name, p, tall, x: 0, z: 0, yaw: 0, way: [], to: '', sits: 0, talks: 0, said: 0 } }
  const nine = DELEGATES.map((d) => person(d.id, d.name, NINE[d.id], NINE[d.id].looks.tall ?? 5.8))
  const gus = person('gus', 'Gus', GUS, GUS.looks.tall ?? 5.8)

  // ---------- who else is about
  const [bird, other] = [penguin(), penguin()]
  other.carries.visible = false
  root.add(bird.root, other.root)
  const given = add(screw(), 0, 0.1, 0)
  given.scale.setScalar(1.6); given.rotation.z = 1.4
  const stone = add(pebble())
  const sky = aurora()
  root.add(sky.root)
  const snow = new T.InstancedMesh(new T.BoxGeometry(1, 0.035, 0.035), still(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false })), 130)
  snow.frustumCulled = false
  snow.visible = !calm
  root.add(snow)
  const lid = add(thing((s) => { box(s, 0, 0, 0, 9.3, 9.3, 0.26, PINE); for (const y of [0.3, 4.6, 8.9]) box(s, 0, y - 0.18, -0.2, 9.3, 0.36, 0.16, PALE); bar(s, [-4.4, 0.4, -0.22], [4.4, 8.9, -0.22], 0.3, paint(PALE)) }), ARRIVE.land[0], 0.06, ARRIVE.land[1] - 5.6)

  // ---------- what the later guests have brought
  const gifts: Record<string, T.Object3D> = {
    crew: (() => { const o = heater(); o.on(true); return add(o.root, 9.8, DECK, -5.4, inward([9.8, -5.4])) })(),
    listener: add(thing((s) => { box(s, 0, 0, 0, 1.8, 2, 1.2, PINE); box(s, 0, 2, 0, 1.6, 1, 0.8, '#8a5a3c'); s.add(new T.CylinderGeometry(0.32, 0.32, 0.1, 16).rotateX(PI / 2).translate(-0.36, 2.5, 0.42), paint('#ecd9b0'), 40); bar(s, [0.6, 3, 0], [1.1, 4.6, 0], 0.05, paint('#aeb8c2')) }), -11, DECK, -2.8, inward([-11, -2.8])),
    cook: add(thing((s) => { s.add(new T.CylinderGeometry(0.62, 0.55, 0.8, 18).translate(0, 0.4, 0), paint('#c9542f'), 40); s.add(new T.CylinderGeometry(0.66, 0.66, 0.1, 18).translate(0, 0.84, 0), paint('#8a3f26'), 40); for (const e of [-1, 1]) box(s, e * 0.7, 0.5, 0, 0.24, 0.14, 0.4, '#8a3f26') }), 1.1, TOP, -1.9),
    rover: thing((s) => { box(s, 0, 0, 0, 1.7, 1.3, 0.12, PALE); box(s, 0, 0.12, 0.05, 1.46, 1.06, 0.06, '#e6b98c'); box(s, 0, 0.12, 0.07, 1.46, 0.3, 0.06, '#b5623a'); s.add(new T.SphereGeometry(0.05, 8, 6).translate(0.3, 0.8, 0.14), paint('#bfe2ff'), 60) }),
    walker: (() => { const o = folding('#e8b23a'); o.open(1); return add(new T.Group().add(o.root), -WIDE - 6, 0, 6, PI / 2) })(),
    pluto: thing((s) => { box(s, 0, 0, 0, 1.1, 1.4, 0.12, '#33363f'); box(s, 0, 0.1, 0.04, 0.9, 1.2, 0.08, '#fff6e2'); for (let i = 0; i < 4; i++) box(s, 0, 0.9 - i * 0.12, 0.07, 0.66, 0.04, 0.05, '#4a4660'); for (const e of [-1, 1]) s.add(new T.SphereGeometry(0.09, 10, 8).scale(1, 1, 0.4).translate(e * 0.07, 0.42, 0.1), paint('#e79a5b'), 60); s.add(new T.ConeGeometry(0.15, 0.2, 10).rotateX(PI).scale(1, 1, 0.4).translate(0, 0.28, 0.1), paint('#e79a5b'), 60) }),
    desk: add(new T.Group().add(thing((s) => { s.add(new T.CylinderGeometry(0.36, 0.42, 0.12, 14).translate(0, 0.06, 0), paint('#2f8f8c'), 40); bar(s, [0, 0.1, 0], [0, 1.1, 0], 0.09, paint('#d9a441')) }), lit((s) => { s.add(new T.CylinderGeometry(0.22, 0.5, 0.5, 14).translate(0, 1.3, 0), paint('#8fe0a8'), 40) })), -2.4, TOP, 1.4),
  }
  walls.wall4.add(gifts.rover, gifts.pluto)
  gifts.rover.position.set(-1.9, 6.1, -0.9); gifts.pluto.position.set(1.5, 6.1, -0.8)
  for (const o of [gifts.rover, gifts.pluto]) o.rotation.y = PI

  // ---------- one's own hands
  const hands = [platter(looks), new T.Group().add(platter(looks))]
  hands[1].scale.x = -1
  root.traverse((o) => { if (o instanceof T.Mesh && o.material instanceof T.MeshLambertMaterial) o.castShadow = o.receiveShadow = true })
  root.add(...hands)
  for (const o of [...Object.values(walls), canopy.root, heat.root, oven, pot, cups, hub, easel, box_.root, spare.root, ...pieces.map((p) => p.root), ...seats.map((c) => c.root), ...nine.map((a) => a.p.root), ...Object.values(gifts)]) lamplit(o)

  // the cups are in the room, and everything else of it is not
  for (const some of [[cups], fixed.filter((o) => o !== cups)]) { root.add(weld(some, root)); some.forEach(scrap) }
  /** What stands still by now is one thing, for as long as it does. */
  const stills = new Map<string, { key: string; is: T.Group }>()
  const rests = (name: string, key: string | null, all: T.Object3D[]) => {
    const had = stills.get(name)
    if (had && had.key !== key) { had.is.removeFromParent(); had.is.traverse((o) => void ((o as T.Mesh).geometry?.dispose())); stills.delete(name) }
    if (key !== null && !stills.has(name)) { const is = weld(all.filter((o) => o.visible), root); root.add(is); stills.set(name, { key, is }) }
    for (const o of all) o.visible &&= key === null
  }

  // ---------- how things are
  const own: Set['own'] = []
  let [first, spot, time] = [true, '', 0]
  /** What has been built, in whatever order that was, and which wall stands where. */
  let built: string[] = []
  let gaps: Gaps = [...NONE]
  let places: Places = [...EMPTY]
  let holds: Wall | null = null
  /** How much snow is in the kettle, while one carries it. */
  let snowIn: number | null = null
  let reads = false
  const loose = new Map<Wall, Point>()
  const goes = new Map<Wall, { gap: number; t: number; from: Pose }>()
  let shows: string | null = null
  const lifts = DELEGATES.map(() => 0)
  let up = 0
  let count: { t: number; pressed: number | null; failed: boolean } | null = null
  let tries = 0
  let wait = { t: 0, sits: false, glides: 0 }
  let [part, sat, raised, wrongs] = [0, 0, 0, 0]
  /** Whether somebody has begun to put it up. */
  let apart = false
  let pick: Pick3 = [0, 0, 0]
  let lay: { t: number; yaw: number } | null = null
  let channel = -1
  let twelve: number | null = null
  let fallen = 1
  let opens: number | null = null
  let warm = 0
  let told = false
  let at = { i: -1, now: 0 }
  let last: Here | null = null
  let sounds_: Parameters<Set['tick']>[2] | null = null
  const lots = new globalThis.Set<string>()
  const solid = (name: string, all: Bare[] | null, h: Here) => { const n = `${id} ${name}`; if (all?.length) { addGround(n, all, h.spot); lots.add(n) } else if (lots.delete(n)) dropLot(n) }
  const post = (x: number, z: number, r: number, low: number, high: number): Bare => ({ kind: 'wall', outline: Array.from({ length: 10 }, (_, i): Point => [x + cos((i / 10) * PI * 2) * r, z + sin((i / 10) * PI * 2) * r]), low, high })
  const now = () => { const s = story(); if (past(s, 'concern')) return { i: OVER, now: 0 }; const q = underWay(s).find((o) => o.id === 'concern'); if (!q) return { i: -1, now: 0 }; const a = stepOf(s, q); return { i: a.i, now: a.now } }
  /** Whether everybody has come, for the last time: from then on the hall is somewhere else, and larger. */
  const tonight = () => past(story(), 'lamp') || (story().at.lamp?.length ?? 0) > 0
  const has = (what: string) => at.i > BUILDS || built.includes(what)
  const whole = () => gaps.every(Boolean) && !goes.size
  const actor = (key: string) => nine.find((a) => a.id === key)!
  const poseAt = (gap: number): Pose => { const g = gapAt(gap); return { at: V(g.x, DECK, g.z), q: new T.Quaternion().setFromAxisAngle(V(0, 1, 0), g.a) } }
  const flat = (x: number, y: number, z: number, yaw: number, tilt = 0): Pose => ({ at: V(x, y, z), q: new T.Quaternion().setFromEuler(new T.Euler(PI / 2 - tilt, yaw, 0, 'YXZ')) })
  const rack = (w: Wall): Pose => { const [x, z] = lies(w); return { at: V(x, 0.3, z), q: new T.Quaternion().setFromEuler(new T.Euler(0.1, PI / 2, 0, 'YXZ')) } }
  const carried = (m: Here['me']): Pose => { const w = m.yaw ?? 0; return flat(m.x - sin(w) * 2.7, m.y + 5.95 + (calm ? 0 : 0.05 * sin(time * 5)), m.z - cos(w) * 2.7, w, 0.14) }
  const done = (what: string) => { built.push(what); save('hall', built); note(BUILD.find((b) => b.id === what)!.then, 'stop'); did('concern:build') }
  const says = (a: Actor, all: string[]) => { a.talks = 2 + all.join('').length / 22; speak(a.name, all) }
  /** Takes over what the story knows, for whoever has just got here. */
  const recall = () => {
    const kept = load<string[]>('hall')
    const n = at.i > BUILDS ? BUILD.length : at.i === BUILDS ? at.now : 0
    built = kept?.length === n ? kept : BUILD.slice(0, n).map((b) => b.id)
    const there = built.filter((b): b is Wall => b.startsWith('wall'))
    gaps = there.length === 6 ? standing(6) : [...NONE]
    if (there.length < 6) for (const w of there) gaps[gaps.findIndex((o, i) => !o && goesInto(w, i))] = w
    places = laid(at.i > PLACES ? 9 : at.i === PLACES ? at.now : 0)
    lifts.fill(at.i > PUSHES ? 1 : 0)
    up = +whole()
    sat = +(at.i >= UNFOLDS)
    part = +(at.i > UNFOLDS)
    if (at.i > WORDS) pick = [2, 2, 2]
  }

  /** What somebody wants to do, and where. */
  const goal = (a: Actor, m: Here['me']): Goal => {
    const i = DELEGATES.findIndex((d) => d.id === a.id)
    const inn = (x: number, z: number, sits = false): Goal => ({ x, z, yaw: facing(x, z, MID), sits })
    if (at.i === OVER) { const n = seatsNow(); const w = (floor((i * n) / 9) / n) * PI * 2; return inn(sin(w) * 7, cos(w) * 7, true) }
    if (at.i <= BUILDS) {
      // as long as nothing has been put up they stand in a circle, so that nobody has anybody behind them
      if (!apart) { const w = (i / 9) * PI * 2; return inn(sin(w) * 6, cos(w) * 6) }
      if (has('heater') && (a.id === 'washington' || a.id === 'london')) { const w = atan2(SPOTS.heater[0], SPOTS.heater[1]) + (a.id === 'london' ? -1 : 1) * 0.42; return inn(sin(w) * 9.4, cos(w) * 9.4) }
      const [x, z] = OUTSIDE[a.id]
      return { x, z, yaw: null, sits: false }
    }
    if (at.i === PLACES && a.id === shows) {
      // along with whoever shows them the way, on their right, and never through the table or a wall
      const w = m.yaw ?? 0
      const [x, z] = [m.x + sin(w) * 1.4 + cos(w) * 3.4, m.z + cos(w) * 1.4 - sin(w) * 3.4]
      const r = hypot(x, z)
      const k = r < 7.4 ? 7.4 / max(r, 0.1) : r > 11.5 && r < 17 ? 11.5 / r : 1
      return { x: x * k, z: z * k, yaw: facing(x * k, z * k, [m.x, m.z]), sits: false }
    }
    const p = places.indexOf(a.id)
    if (p < 0) { const r = RING(i); return inn(r.x, r.z) }
    const o = placeAt(p, at.i >= UNFOLDS ? 7 : TABLE.stand)
    return inn(o.x, o.z, at.i >= UNFOLDS)
  }
  /** One of them has their chair outside. */
  const seatsNow = () => chairs(story()) - +seated(story()).some((g) => g.id === 'walker')
  const floorAt = (r: number) => (r < WIDE ? DECK : r < WIDE + 1.4 ? 0.26 : 0)
  const grip = V(0, 0, 0)
  function acts(a: Actor, g: Goal, h: Here, seconds: number, seat = SEAT) {
    const key = `${g.x.toFixed(1)} ${g.z.toFixed(1)}`
    if (first) [a.x, a.z, a.yaw, a.sits, a.to, a.way] = [g.x, g.z, g.yaw ?? facing(g.x, g.z, ARRIVE.land), +g.sits, key, []]
    if (key !== a.to) { a.to = key; a.way = route([a.x, a.z], [g.x, g.z], doorOf(gaps)) }
    let pace = 0
    const next = a.way[0]
    if (next && a.sits < 0.05) {
      const [dx, dz] = [next[0] - a.x, next[1] - a.z]
      const far = hypot(dx, dz)
      const rest = far + a.way.slice(1).reduce((s, p, i) => s + hypot(p[0] - a.way[i][0], p[1] - a.way[i][1]), 0)
      pace = rest < 0.1 ? 0 : min(rest > 14 ? 9 : 5.4, 1.5 + rest * 2.4)
      const go = min(far, max(1, pace) * seconds)
      if (far > 0.001) { a.x += (dx / far) * go; a.z += (dz / far) * go }
      if (far - go < 0.05) a.way.shift()
    }
    const near = hypot(h.me.x - a.x, h.me.z - a.z)
    const yaw = pace > 0.4 && next ? facing(a.x, a.z, next) : g.yaw !== null && (g.sits || g.stays || !(a.talks > 0 && near < 12)) ? g.yaw : near < 45 ? facing(a.x, a.z, [h.me.x, h.me.z]) : a.yaw
    a.yaw += atan2(sin(yaw - a.yaw), cos(yaw - a.yaw)) * (1 - exp(-7 * seconds))
    a.sits = calm && !a.way.length ? +g.sits : toward(a.sits, +(g.sits && !a.way.length), seconds * 1.6)
    a.talks = max(0, a.talks - seconds)
    const k = ease(a.sits)
    const y = floorAt(hypot(a.x, a.z)) + k * (seat - (2.12 * a.tall) / 5.8)
    a.p.root.position.set(a.x, y - (h.land?.(a.x, a.z) ?? 0), a.z)
    a.p.root.rotation.y = a.yaw
    a.p.stride(seconds, pace, true)
    if (k > 0.35) a.p.sit()
    a.p.talk(a.talks > 0)
    return y
  }

  // ---------- paper
  /** Pictures and no words. What is still missing has a box around it. */
  const drawGuide = () => guide.draw(`${at.i} ${built}`, (p, w, hh) => {
    p.fillStyle = '#fff6e2'; p.fillRect(0, 0, w, hh)
    const [cw, ch] = [w / 4, hh / 3]
    const path = (...q: number[][]) => { p.beginPath(); q.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.stroke() }
    const cell = (n: number, ok: boolean, draw: () => void) => {
      p.save(); p.translate((n % 4) * cw + cw / 2, floor(n / 4) * ch + ch / 2)
      p.lineJoin = 'round'
      if (!ok) { p.lineWidth = 6; p.strokeStyle = RUST; p.setLineDash([13, 9]); p.strokeRect(-cw * 0.45, -ch * 0.45, cw * 0.9, ch * 0.9); p.setLineDash([]) }
      p.lineWidth = 5; p.strokeStyle = '#2a2438'
      draw()
      if (ok) { p.strokeStyle = '#2f8f8c'; p.lineWidth = 9; path([cw * 0.26, ch * 0.3], [cw * 0.32, ch * 0.38], [cw * 0.42, ch * 0.2]) }
      p.restore()
    }
    p.strokeStyle = '#c3b8a4'; p.lineWidth = 2
    for (let i = 1; i < 4; i++) path([i * cw, 0], [i * cw, hh])
    for (let i = 1; i < 3; i++) path([0, i * ch], [w, i * ch])
    const ring = (x: number, y: number, r: number, fill?: string) => { p.beginPath(); p.arc(x, y, r, 0, PI * 2); if (fill) { p.fillStyle = fill; p.fill() } p.stroke() }
    const head = (x: number, y: number, k = 1) => { ring(x, y, 9 * k); path([x, y + 9 * k], [x, y + 34 * k]); path([x - 12 * k, y + 18 * k], [x + 12 * k, y + 18 * k]) }
    WALLS.forEach((g, i) => cell(i, has(g), () => {
      const [a, b] = [cw * 0.32, ch * 0.32]
      p.strokeRect(-a, -b, a * 2, b * 2)
      p.fillStyle = EDGE[i % 3]; p.beginPath()
      if (i % 3 === 0) p.arc(0, b, 20, PI, 0)
      else if (i % 3 === 1) p.rect(-18, b - 26, 36, 26)
      else { p.moveTo(-22, b); p.lineTo(0, b - 32); p.lineTo(22, b); p.closePath() }
      p.fill(); p.stroke()
      if (i === 0) p.strokeRect(-a * 0.8, -b * 0.5, a * 0.5, b * 1.5)
      if (i === 1) p.strokeRect(-a * 0.6, -b * 0.7, a * 1.2, b * 0.8)
      if (i === 2) p.strokeRect(-a * 0.25, -b * 0.7, a * 0.5, b * 0.6)
    }))
    cell(6, has('heater'), () => { p.strokeRect(-26, -20, 52, 40); for (const e of [-1, 1]) { head(e * 66, -24); p.beginPath(); p.moveTo(e * 26, 0); p.quadraticCurveTo(e * 44, 26, e * 56, -4); p.stroke() } })
    cell(7, has('kettle'), () => { ring(0, 8, 30); path([26, -2], [52, -24]); p.beginPath(); p.arc(0, -18, 20, PI, 0); p.stroke(); for (const e of [-1, 0, 1]) path([e * 16 - 50, -40], [e * 16 - 50, -28]) })
    cell(8, at.i > PLACES, () => { ring(0, 0, 46); ring(0, 0, 10); for (let i = 0; i < 9; i++) { const b = (i / 9) * PI * 2; path([sin(b) * 10, cos(b) * 10], [sin(b + 0.12) * 28, cos(b + 0.12) * 28], [sin(b) * 46, cos(b) * 46]) } })
    cell(9, at.i > PUSHES, () => { path([-62, 14], [62, 14]); for (let i = -2; i <= 2; i++) { head(i * 25, -34, 0.8); path([i * 25, 14], [i * 25, 42]) } })
    cell(10, at.i > WAITS, () => { path([-14, -34], [14, -34], [5, -22], [5, 22], [0, 38], [-5, 22], [-5, -22], [-14, -34]); for (let i = 0; i < 4; i++) path([-9, -12 + i * 11], [9, -16 + i * 11]) })
    // ten chairs, and nine people
    cell(11, at.i > UNFOLDS, () => { ring(0, 0, 24); for (let i = 0; i < 10; i++) { const b = (i / 10) * PI * 2; const [x, y] = [sin(b) * 44, -cos(b) * 44]; p.strokeRect(x - 7, y - 7, 14, 14); if (i) ring(x, y, 4, '#2a2438') } })
  })
  const drawPile = (n: number) => originals.draw(`${n}`, (p, w, hh) => {
    p.fillStyle = '#ffe9b8'; p.fillRect(0, 0, w, hh)
    p.strokeStyle = '#d9b98a'; p.lineWidth = 2
    for (let i = 0; i < n; i++) { p.save(); p.translate(w / 2, hh / 2); p.rotate((i - 4) * 0.012); p.strokeRect(-w * 0.47, -hh * 0.46, w * 0.94, hh * 0.92); p.restore() }
    // each of them is pale, and wrong somewhere. What they agree on gets dark, and the mistakes stay as pale as one sheet
    p.strokeStyle = '#4a2f1e'; p.lineCap = p.lineJoin = 'round'
    const tall = hh * 0.59
    for (let i = 0; i < n; i++) {
      p.globalAlpha = 0.17
      p.fillStyle = '#8f8c98'; p.beginPath(); p.arc(w / 2, hh / 2 - 0.32 * tall, 0.36 * tall, 0, PI * 2); p.fill()
      for (const { line, thick } of smudge(i)) {
        p.lineWidth = thick * tall * 1.5; p.beginPath()
        line.forEach(([x, y], k) => p[k ? 'lineTo' : 'moveTo'](w / 2 + x * tall * 1.42 * (y > -0.35 ? 0.704 : 1), hh / 2 - y * tall))
        p.stroke()
      }
    }
    p.globalAlpha = 1
  })
  const drawMinutes = () => minutes.draw(`${at.i > SIGNS}`, (p, w, hh, font) => {
    p.fillStyle = '#fff6e2'; p.fillRect(0, 0, w, hh)
    p.fillStyle = '#2a2438'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = `800 ${hh * 0.075}px ${font}`
    p.fillText('THE ASSEMBLY OF WHOM', w / 2, hh * 0.11); p.fillText('IT MAY CONCERN', w / 2, hh * 0.2)
    p.font = `700 ${hh * 0.055}px ${font}`
    p.fillText(PROMISE, w / 2, hh * 0.33, w * 0.94); p.fillText('There is always one more chair than people.', w / 2, hh * 0.42, w * 0.94)
    p.strokeStyle = '#4a6fb5'; p.lineWidth = 4; p.lineJoin = 'round'
    for (let i = 0; i < 9 + +(at.i > SIGNS); i++) { const [x, y] = [w * (0.12 + (i % 3) * 0.29), hh * (0.56 + floor(i / 3) * 0.12)]; p.beginPath(); for (let k = 0; k <= 14; k++) { const [u, v] = [x + (k / 14) * w * 0.2, y + sin(k * (1.3 + i * 0.23) + i) * hh * 0.026 * (1 - k / 20)]; if (k) p.lineTo(u, v); else p.moveTo(u, v) } p.stroke() }
  })

  /** Gus answers, and asks whether there is anything else, until there isn't. */
  const asks = (line: string) => ask('Gus', [line], [...BENCH_ASKS.map((b) => b.ask), 'That is all'], (n) => { if (BENCH_ASKS[n]) { gus.talks = 5; asks(BENCH_ASKS[n].say) } else if (now().i === BENCHES) did('concern:bench') })
  const inside = (m: { x: number; z: number }) => hypot(m.x, m.z) < ROUND
  const turnsNo = (all: readonly string[]) => note(all[wrongs++ % all.length], 'stop')

  /** Giza would like to have it in writing. One after the other they say something about that, and then one signs. */
  const signs = (n = 0): void => {
    const [who, all] = SIGNING[n] ?? []
    const on = () => (n + 1 < SIGNING.length ? signs(n + 1) : undefined)
    if (n + 1 === SIGNING.length) { const a = actor(who!); a.talks = 3; return ask(a.name, all!, [SIGN], () => { if (now().i === SIGNS) did('concern:sign'), sounds_?.bell() }) }
    if (who) { const a = actor(who); a.talks = 2 + all!.join('').length / 22; speak(a.name, all!, on) } else { for (const a of nine) a.talks = 2.5; speak('All nine, at the same moment', all!, on) }
  }

  function use(what: string): boolean {
    const h = last
    const s = sounds_
    if (!h || !s) return false
    const [kind, key] = what.split(':')
    if (kind === 'lid') opens = 0, s.door()
    else if (kind === 'wall') { holds = key as Wall; loose.delete(holds); s.hum() }
    else if (kind === 'drop' && holds) { const w = h.me.yaw ?? 0; loose.set(holds, [h.me.x - sin(w) * 2.7, h.me.z - cos(w) * 2.7]); holds = null; note(ASIDES.dropped, 'stop') }
    else if (kind === 'gap' && holds) {
      if (!goesInto(holds, +key)) return turnsNo(ASIDES.wrongWall), true
      goes.set(holds, { gap: +key, t: 0, from: carried(h.me) }); gaps[+key] = holds; holds = null
    } else if (kind === 'heater') done('heater'), s.hum()
    else if (kind === 'kettle') snowIn = 0
    else if (kind === 'heap' && snowIn !== null) { snowIn++; s.fire() }
    else if (kind === 'stove') { snowIn = null; done('kettle'); s.fire() }
    else if (kind === 'guide') { reads = !reads; if (reads) note(ASIDES.sheet[1], 'stop') }
    else if (kind === 'who') {
      const a = actor(key)
      const d = DELEGATES.find((o) => o.id === key)!
      if (at.i === PLACES && !places.includes(key)) shows = key, says(a, [d.first])
      else if (at.i < OVER && !a.said) a.said++, says(a, [d.heard])
      else { a.said++; says(a, [at.i === OVER ? ASIDES.again[key] : at.i <= BUILDS && a.said % 2 === 0 ? d.first : d.talk]) }
    } else if (kind === 'place' && shows) {
      if (!fits(places, shows, +key)) return turnsNo(ASIDES.wrongPlace), true
      places[+key] = shows; actor(shows).talks = 1.5; shows = null
      s.door(); did('concern:place')
    } else if (kind === 'count') { if (count) count.pressed ??= count.t; else { count = { t: 0, pressed: null, failed: false }; tries++; note(COUNT[0], 'stop'); s.hum() } }
    else if (kind === 'sit') { wait = { t: wait.t, sits: true, glides: 0.6 }; if (daylight().up < -1) note(ASIDES.penguinDark, 'stop') }
    else if (kind === 'part') part ||= 0.001, s.door()
    else if (kind === 'word') {
      const g = +key
      pick = pick.map((v, i) => (i === g ? (v + 1) % 3 : v)) as Pick3
      const no = against(NOES, pick)
      if (!no.length) { raised = 5; s.bell(); did('concern:motion'); return true }
      const n = no.find((o) => o.gap === g) ?? no[0]
      const a = actor(n.who)
      a.talks = 3; note(`${a.name}: “${n.say}”`, 'stop')
    } else if (kind === 'light') lay ??= { t: 0, yaw: h.me.yaw ?? 0 }
    else if (kind === 'dial' && twelve === null) {
      channel = min(TWELVE, channel + 1)
      phones.turn(channel); s.hum()
      note(`${channel + 1}. ${CHANNELS[channel]}`, 'stop')
      if (channel === TWELVE) {
        const g = h.spot
        const to = (x: number, y: number, z: number): [number, number, number] => { const [u, v] = turned(g.x, g.z, g.turn, [x, z]); return [u, h.ground + y, v] }
        const [u, v] = stopsAt(0, doorOf(gaps))
        const glove = box_.glove.getWorldPosition(V(0, 0, 0))
        // without anybody who films it, it goes on by itself
        if (!cue.twelve?.({ glove: [glove.x, glove.y, glove.z], gus: to(u, DECK, v), table: to(0, TABLE.high, 0) })) twelve = 0
      }
    } else if (kind === 'bench') { gus.talks = 8; speak('Gus', BENCH.slice(0, -1), () => asks(BENCH.at(-1)!)) }
    else if (kind === 'sign') signs()
    else if (kind === 'tonight') { if (wants(story(), 'lamp:in')) did('lamp:in'); s.door(); toSameRoom() }
    else return false
    return true
  }

  return {
    root, own, use,
    within: (x, z, y) => up > 0.9 && hypot(x, z) < ROUND && y < 12,
    via: () => null,
    lead(m) {
      const to = ((): readonly (readonly number[])[] => {
        if (at.i === BUILDS) {
          if (holds) { const w = holds; return gaps.flatMap((o, i) => (!o && goesInto(w, i) ? [[gapAt(i).x, gapAt(i).z]] : [])) }
          if (snowIn !== null) return [snowIn < SNOWS ? SPOTS.heap : SPOTS.stove]
          return [...(has('heater') ? [] : [SPOTS.heater]), ...(has('kettle') ? [] : [SPOTS.kettle]), ...WALLS.filter((w) => !gaps.includes(w)).map((w) => loose.get(w) ?? lies(w))].slice(0, 4)
        }
        if (at.i === WAITS) return wait.sits ? [] : [SPOTS.screw]
        const spot = ({ [UNFOLDS]: SPOTS.left, [WORDS]: SPOTS.board, [DIALS]: SPOTS.hark, [BENCHES]: SPOTS.bench } as Record<number, readonly number[]>)[at.i]
        if (spot) return [spot]
        return [PLACES, PUSHES, LIGHTS, SIGNS].includes(at.i) && !inside(m) ? [MID] : []
      })().map(([x, z]): Point => [x, z])
      // whatever is on the other side of a wall is behind the door
      if (!whole() || !to.length || inside(m) === inside({ x: to[0][0], z: to[0][1] })) return to
      const d = doorOf(gaps)
      const r = inside(m) ? 16.5 : 11
      return [[sin(d) * r, cos(d) * r]]
    },
    tick(h, seconds, sounds) {
      last = h; sounds_ = sounds
      const m = h.me
      const w = m.yaw ?? 0
      time += seconds
      root.position.y = h.ground
      const was = at.i
      at = now()
      apart = at.i > BUILDS || (at.i === BUILDS && (apart || at.now > 0 || !!holds || snowIn !== null))
      if (first || at.i < was || at.i > was + 1) {
        first = true; recall()
        fallen = at.i <= 0 && abs(m.x - ARRIVE.land[0]) < 5 && m.z > 60 ? 0 : 1
        opens = fallen ? null : -2.6
      }
      const here = `${h.spot.x} ${h.spot.z} ${h.spot.turn}`
      if (here !== spot) { spot = here; for (const n of lots) moveLot(n, h.spot) }
      const blow = wind(calm ? 1.2 : time)
      const off = hypot(m.x, m.z)

      if (at.i === BUILDS && !told && off < 24) told = true, note(ASIDES.patch, 'stop')

      // ---------- the lid of the crate that one is in
      if (opens !== null) {
        const b = opens
        opens += seconds
        if (b < 0 && opens >= 0) sounds.door()
        if (opens > 0) fallen = calm ? 1 : min(1, (opens * opens) / 1.1)
        if (fallen === 1) opens = null, sounds.rock()
      }
      lid.rotation.x = -fallen * (PI / 2 - 0.02)
      if (first || (fallen === 0) !== lots.has(`${id} lid`)) solid('lid', fallen === 0 ? [{ kind: 'wall', outline: [[7.3, 60], [16.7, 60], [16.7, 60.6], [7.3, 60.6]], low: 0, high: 9.4 }] : null, h)

      // ---------- walls
      let news = first
      for (const g of WALLS) {
        let pose: Pose
        const go = goes.get(g)
        const old = loose.get(g)
        if (go) {
          go.t += seconds
          const to = poseAt(go.gap)
          const k = calm ? 1 : ease(go.t / 1.25)
          pose = { at: go.from.at.clone().lerp(to.at, k), q: go.from.q.clone().slerp(to.q, k) }
          pose.at.y += sin(k * PI) * 0.8
          if (go.t > 1.25) { goes.delete(g); done(g); sounds.door(); news = true }
        } else if (holds === g) pose = carried(m)
        else if (old) {
          const next = calm ? DRIFT : slides(old, seconds * (0.5 + blow.hard))
          loose.set(g, next)
          // more than one of them may end up there
          pose = flat(next[0], 0.5 + [...loose.keys()].indexOf(g) * 0.7, next[1], 0.6 + (next === DRIFT ? 0 : 0.2 * sin(time * 2)), next === DRIFT ? 0.35 : 0)
        } else if (gaps.includes(g)) pose = poseAt(gaps.indexOf(g))
        else pose = rack(g)
        walls[g].position.copy(pose.at); walls[g].quaternion.copy(pose.q)
      }
      if (news) solid('walls', wallSolids(gaps).map((s) => ({ kind: 'wall' as const, ...s })), h)
      if (first) solid('things', [post(SPOTS.heater[0], SPOTS.heater[1], 1.4, DECK, 3.6), post(SPOTS.stove[0], SPOTS.stove[1], 1.4, DECK, 3.4), post(hx, hz, 2.3, DECK, 8), post(-3.2, -10.6, 1.3, DECK, 3)], h)
      if (first || (at.i >= WORDS) !== lots.has(`${id} board`)) solid('board', at.i >= WORDS ? [post(bx, bz, 1.5, DECK, 7)] : null, h)
      // on the last evening what is behind the door is a place of its own: game/places/sameroom.ts
      const late = tonight()
      if (first || late !== lots.has(`${id} tonight`)) solid('tonight', late ? [post(sin(doorOf(gaps)) * ROUND, cos(doorOf(gaps)) * ROUND, 2.6, 0, 8), post(SHEETED[0], SHEETED[1], 4.4, 0, 13), ...SHIPS.map(([x, z, r]) => post(x, z, r * 0.7, 0, r))] : null, h)
      parked.visible = gate_.visible = drape.visible = late
      if (late) { const g = doorOf(gaps); drape.position.set(sin(g) * (ROUND - 0.3), DECK, cos(g) * (ROUND - 0.3)); drape.rotation.y = g }
      if (first || (at.i >= PLACES) !== lots.has(`${id} table`)) solid('table', at.i >= PLACES ? [post(0, 0, 4.2, DECK, TABLE.high)] : null, h)
      if (holds && !inside(m)) h.ride(0, turned(0, 0, h.spot.turn, [blow.x * seconds, blow.z * seconds]))

      // ---------- the roof goes up when the last wall is in
      const all = whole()
      if (all && up === 0) sounds.fire()
      up = calm ? +all : toward(up, +all, seconds / 2.8)
      canopy.open(up, calm ? 0 : time, blow.hard)
      const day = daylight()
      warm += ((up > 0.9 ? 0.12 + 0.5 * day.dark : 0.03) - warm) * (first ? 1 : 1 - exp(-2 * seconds))
      warmth(warm)
      const lamps = up > 0.9 && (day.dark > 0.25 || at.i >= BENCHES || tonight())
      GLOW.color.set(lamps ? '#ffd68a' : '#cfe4ee')
      // from inside one still sees out
      GLOW.opacity = lamps && !inside(m) ? 0.92 : 0.22
      const hour = hourHere()
      coat.visible = up > 0.9 && day.dark < 0.5 && (hour > 19.5 || hour < 6)

      // ---------- heater, stove, kettle
      const hot = has('heater')
      const [lon, wash] = [actor('london'), actor('washington')]
      const free = at.i === OVER && seated(story()).some((g) => g.id === 'crew')
      heat.on(hot && !free && (at.i !== BUILDS || (!lon.way.length && !wash.way.length)))
      const tea = has('kettle')
      glow.visible = tea || snowIn !== null
      if (snowIn !== null) { pot.position.set(m.x - sin(w) * 2 + cos(w) * 0.55, m.y + 3.5, m.z - cos(w) * 2 - sin(w) * 0.55); pot.rotation.y = w + 0.5 } else if (tea) pot.position.set(SPOTS.stove[0], DECK + 2.7, SPOTS.stove[1])
      else pot.position.set(SPOTS.kettle[0], 0.05, SPOTS.kettle[1])
      pot.scale.setScalar(snowIn === null ? 1 : 0.62)
      steam.visible = tea
      if (tea) {
        for (let i = 0; i < steam.count; i++) { const k = ((calm ? 0 : time * 0.35) + i / steam.count) % 1; const s = 0.08 + 0.34 * sin(k * PI); steam.setMatrixAt(i, new T.Matrix4().makeScale(s, s, s).setPosition(SPOTS.stove[0] + 0.9 + 0.3 * sin(k * 5 + i), DECK + 3.6 + k * 2.6, SPOTS.stove[1] + 0.2 * cos(k * 4 + i * 2))) }
        steam.instanceMatrix.needsUpdate = true
      }

      // ---------- everybody
      const cord = hot && !free
      nine.forEach((a, i) => {
        a.p.root.visible = at.i >= 0 && !tonight()
        const y = acts(a, goal(a, m), h, seconds)
        const seat = places.indexOf(a.id)
        const there = seat >= 0 && (!a.way.length || at.i >= WAITS)
        const o = pieces[i]
        const l = lifts[i]
        o.root.visible = at.i >= PLACES
        // whoever has a piece holds it: upright on the way, and with its tip on the floor at its place
        const turn = there ? placeAt(seat).a : a.yaw
        const r = TABLE.r + 0.35 * (1 - l)
        const rim = there ? V(sin(turn) * r, TABLE.high, cos(turn) * r) : V(a.x - sin(a.yaw) * 1.25, y + 0.74 * a.tall, a.z - cos(a.yaw) * 1.25)
        o.root.rotation.set(there ? -0.99 * (1 - l) : -1.5, turn, 0)
        o.root.position.copy(rim).sub(V(0, 0, TABLE.r).applyEuler(o.root.rotation))
        o.leg(ease((l - 0.35) / 0.65))
        const mine = cord && (a === wash || a === lon)
        if (at.i >= PLACES && at.i < WAITS) for (const e of [0, 1] as const) a.p.hand(e, grip.set(e ? 0.95 : -0.95, rim.y - y - 0.02, there ? -max(0.4, hypot(a.x, a.z) - r) : -1.2))
        else {
          a.p.hand(0, null)
          a.p.hand(1, raised > 0 ? grip.set(0.75, a.tall + 0.9 + (calm ? 0 : 0.08 * sin(time * 3 + i)), -0.3) : mine ? grip.set(0.75, a.sits > 0.5 ? 2.9 : 2.7, -0.7) : null)
        }
      })
      raised = max(0, raised - seconds)
      // the cable goes wherever the two of them go
      wire.root.visible = wire2.root.visible = cord
      if (cord) for (const [c, a, e] of [[wire, wash, 1], [wire2, lon, -1]] as const) {
        const t = heat.root.rotation.y
        const from = V(SPOTS.heater[0] + cos(t) * e * 1.9, DECK + 1.35, SPOTS.heater[1] - sin(t) * e * 1.9)
        const to = V(a.x + cos(a.yaw) * 0.75 - sin(a.yaw) * 0.6, DECK + 2.6 - 0.9 * a.sits, a.z - sin(a.yaw) * 0.75 - cos(a.yaw) * 0.6)
        c.hang(from, to, min(1.5, 0.3 + from.distanceTo(to) * 0.12))
      }

      // ---------- one, two, three
      if (count) {
        const c = count
        const b = c.t
        c.t += seconds
        const said = min(2, floor(c.t / BEAT))
        if (!c.failed && said !== min(2, floor(b / BEAT))) note(COUNT[said], 'stop'), sounds.hum()
        const late = c.pressed === null ? null : c.pressed - 2 * BEAT
        // the first time somebody always goes early
        if (!c.failed && (tries === 1 && !at.now ? c.t > 1.4 * BEAT : late === null ? c.t > 2 * BEAT + TOGETHER / 2 + 0.1 : !onThree(late, TOGETHER))) { c.failed = true; c.t = max(c.t, 2 * BEAT); note(TOO_EARLY[(tries - 1) % TOO_EARLY.length], 'stop') }
        const good = late !== null && !c.failed && c.t > 2 * BEAT
        const t = c.t - 2 * BEAT
        lifts.forEach((l, i) => { lifts[i] = good ? toward(l, 1, seconds * 1.5) : !c.failed ? l : t < 0.5 + i * 0.12 ? toward(l, i % 3 ? 0.5 : 0.7, seconds * 1.3) : toward(l, 0, seconds * 0.55) })
        if (c.failed && floor(t * 3) !== floor((t - seconds) * 3) && t < 1.8) sounds.hum()
        if (good && lifts.every((l) => l === 1)) { count = null; sounds.rock(); sounds.bell(); did('concern:push') } else if (c.failed && t > 1.8 && lifts.every((l) => l === 0)) count = null
      }
      hub.visible = at.i >= WAITS
      lamp.light.visible = at.i >= LIGHTS || up > 0.9

      // ---------- the penguin
      const [cx, cz] = SPOTS.screw
      if (wait.sits && wait.glides > 0) { const k = min(1, (seconds / wait.glides) * 1.6); wait.glides -= seconds; h.ride(0, turned(0, 0, h.spot.turn, [(cx - m.x) * k, (cz - m.z) * k])) }
      else if (at.i === WAITS && wait.sits && hypot(m.x - cx, m.z - cz) > 2 && wait.t < GIVEN) { wait.sits = false; note(ASIDES.screwWalk, 'stop') }
      if (at.i > WAITS && first) wait.t = 40
      if (wait.sits || wait.t >= GIVEN) { const b = wait.t; wait.t = min(40, wait.t + seconds); if (at.i === WAITS && b < 24 && wait.t >= 24) wait.sits = false, did('concern:screw') } else wait.t = max(0, wait.t - seconds * 1.4)
      const p = penguinAt(wait.t)
      const back = !wait.sits && wait.t > 0 && wait.t < GIVEN && p.pace > 0
      bird.root.position.set(p.x, 0.02, p.z); bird.root.rotation.y = p.yaw + (back ? PI : 0)
      bird.tick(calm ? 0 : seconds, p.pace, p.does)
      bird.carries.visible = at.i <= WAITS && wait.t < GIVEN
      const by = penguinAt(GIVEN - 1)
      given.visible = wait.t >= GIVEN && wait.t < 27
      given.position.set(by.x + 0.2, 0.12, by.z + 0.9)
      stone.visible = wait.t < 24; stone.position.set(by.x - 0.9, 0, by.z + 0.8)
      const [ox, oz] = [HOME[0] - 6, HOME[1] + 9]
      other.root.position.set(ox, 0.02, oz); other.root.rotation.y = facing(ox, oz, [p.x, p.z]); other.tick(calm ? 0 : seconds, 0, wait.t > 0 ? 'stand' : 'look')

      // ---------- chairs
      if (part > 0 && part < 1) { part = calm ? 1 : min(1, part + seconds * 0.9); if (part === 1) sounds.bell(), at.i === UNFOLDS && did('concern:chair') }
      leftover.visible = at.i >= WAITS && at.i < OVER; spare.open(part)
      sat = calm ? +(at.i >= UNFOLDS) : toward(sat, +(at.i >= UNFOLDS), seconds * 0.9)
      const many = at.i === OVER ? seatsNow() : 9
      seats.forEach((c, i) => {
        c.root.visible = at.i >= WAITS && i < many
        if (!c.root.visible) return
        const a = (i / many) * PI * 2
        const r = at.i === OVER ? 7 : 7 + (1 - sat) * 2.2
        c.open(sat)
        c.root.position.set(sin(a) * r, DECK, cos(a) * r); c.root.rotation.y = a
      })

      rests('chairs', sat === 1 && at.i >= UNFOLDS ? `${many}` : null, seats.map((c) => c.root))
      rests('table', at.i >= WAITS ? 'up' : null, pieces.map((p) => p.root))
      canopy.gores.forEach((g) => void (g.visible = true))
      rests('roof', up === 1 ? 'up' : null, canopy.gores)

      // ---------- paper, light, and what is on the table
      if (at.i < SIGNS) written.draw(BOARD, pick); else written.write(['NOBODY WALKS', 'THROUGH A DOOR', 'WITH A WEAPON.']); drawGuide(); drawMinutes()
      easel.visible = at.i >= WORDS
      if (lay) {
        const b = lay.t
        lay.t += seconds
        if (floor(b / 0.5) !== floor(lay.t / 0.5) && lay.t < 5) sounds.hum()
        if (b <= 6.4 && lay.t > 6.4) sounds.bell(), at.i === LIGHTS && did('concern:light')
      }
      const down = lay ? DELEGATES.filter((_, i) => lay!.t > i * 0.5 + 0.9).length : at.i > LIGHTS ? 9 : 0
      drawPile(down)
      pile.visible = down > 0 && at.i < OVER
      if (lay) pile.rotation.y = lay.yaw
      flying.forEach((f, i) => {
        const k = lay ? (lay.t - i * 0.5) / 0.9 : -1
        f.visible = k > 0 && k < 1
        if (!f.visible) return
        f.position.set(nine[i].x, TOP + 0.9, nine[i].z).lerp(V(0, TABLE.high + 0.95, 0), ease(k)); f.position.y += sin(k * PI) * 0.35
        f.rotation.set(-PI / 2 + 0.6 * k, lay!.yaw, 0, 'YXZ')
      })
      const gate = doorOf(gaps)
      paper.visible = at.i >= SIGNS
      paper.position.set(sin(EMPTY_SEAT) * 3, TOP + 0.03, cos(EMPTY_SEAT) * 3); paper.rotation.y = EMPTY_SEAT

      // ---------- channel twelve, and Gus, who has come with the cups
      phones.root.visible = channel < 0 && at.i <= DIALS
      phones.root.position.set(hx - sin(harkTurn) * 2.3 + cos(harkTurn) * 1.5, DECK + 2.62, hz - cos(harkTurn) * 2.3 - sin(harkTurn) * 1.5); phones.root.rotation.set(-1.2, harkTurn + 0.4, 0, 'YXZ')
      if (twelve !== null) { twelve += seconds; if (twelve > 4.5) { twelve = null; gus.talks = 3; if (at.i === DIALS) did('concern:twelve') } }
      const film = timeOf('channel-twelve')
      const filmed = film === null || calm ? null : gloveAt(film)
      if (film !== null && film > SPEAKS + 0.9 && film < SPEAKS + 4) gus.talks = 0.3
      // the glove leaves the glass, and is back again, as if nothing had been
      box_.glove.position.set(0.95 + (twelve ? 0.5 * sin(min(1, twelve / 2) * PI) : 0), 4.2 + (calm ? 0 : 0.03 * sin(time * 0.8)), -1.74)
      box_.glove.rotation.z = 0; box_.glove.scale.setScalar(1)
      if (filmed) {
        // it leans to the side of the crate where the door is
        const side = Math.sign(cos(harkTurn) * (sin(gate) * 12.4 - hx) - sin(harkTurn) * (cos(gate) * 12.4 - hz)) || 1
        box_.glove.position.y += filmed.up; box_.glove.position.z -= 0.08 * filmed.flat
        box_.glove.rotation.z = -side * 0.75 * filmed.tips
        box_.glove.scale.set(1 + 0.07 * filmed.flat, 1 + 0.07 * filmed.flat, 1 - 0.3 * filmed.flat)
      }
      box_.reach()
      // nobody sees Gus wait outside: they set off while one looks at the glass
      gus.p.root.visible = at.i > DIALS ? at.i < OVER : at.i === DIALS && (film !== null ? film > COMES : channel === TWELVE)
      sledge.visible = at.i >= LIGHTS && at.i < OVER
      if (at.i >= DIALS && at.i < OVER) {
        const crate = CRATES.find((c) => c[0] === 20)!
        const stop = stopsAt((film !== null ? calm || film > COMES : channel === TWELVE) ? 0 : 19, gate)
        if (gus.to === '') [gus.x, gus.z] = [SPOTS.sled[0] - 3, SPOTS.sled[1] + 4]
        acts(gus, at.i === DIALS ? { x: stop[0], z: stop[1], yaw: film !== null && film < FILM ? facing(stop[0], stop[1], [eye[0], eye[2]]) : facing(sin(gate), cos(gate), MID), sits: false, stays: film !== null } : { x: crate[0], z: crate[1], yaw: 0.1, sits: true }, h, seconds, crate[3] + 0.12)
      }

      // ---------- what they have brought since
      const came = new globalThis.Set(seated(story()).map((g) => g.id))
      for (const [k, o] of Object.entries(gifts)) o.visible = came.has(k)

      // ---------- what one has in one's hands
      const [hold, high, far] = holds ? [1.5, 5.9, 2.25] : reads ? [0.78, 4.42, 1.5] : [0.82, 3.5, 1.95]
      hands.forEach((o, i) => {
        o.visible = !!holds || reads || (snowIn !== null && i === 1)
        const x = (i ? 1 : -1) * hold
        o.position.set(m.x - sin(w) * far + cos(w) * x, m.y + high, m.z - cos(w) * far - sin(w) * x); o.rotation.y = w
      })
      if (reads) { pinned.position.set(m.x - sin(w) * 1.55, m.y + 4.58, m.z - cos(w) * 1.55); pinned.rotation.set(-0.3, w, 0, 'YXZ'); pinned.scale.setScalar(0.52) } else { pinned.position.set(sx + 0.02, 4.45, sz + 0.2); pinned.rotation.set(0, 0.1, 0); pinned.scale.setScalar(1) }

      // ---------- the air
      sky.tick(calm ? 0 : seconds, max(0, min(1, (day.dark - 0.7) / 0.25)) * 0.85)
      if (!calm) {
        const M = new T.Matrix4()
        const reach = 70
        const wrap = (v: number, mid: number) => ((((v - mid) % reach) + reach * 1.5) % reach) - reach / 2 + mid
        for (let i = 0; i < snow.count; i++) {
          const [a, b, c] = [sin(i * 12.99) * 43758.5, sin(i * 78.2) * 24634.6, sin(i * 39.4) * 9631.2].map((v) => v - floor(v))
          const [x, z] = [wrap(a * reach + time * (14 + 9 * c), m.x), wrap(b * reach - time * (4.6 + 3 * c), m.z)]
          const hide = hypot(x, z) < WIDE || hypot(x - m.x, z - m.z) < 3.5
          M.makeRotationY(0.32).scale(hide ? V(0, 0, 0) : V((0.5 + 1.4 * blow.hard) * (0.6 + b * 0.8), 1, 1)).setPosition(x, 0.12 + (i % 4 ? c * 1.1 : c * 7) + 0.2 * sin(time * 2 + i), z)
          snow.setMatrixAt(i, M)
        }
        snow.instanceMatrix.needsUpdate = true
      }

      // the board wants to be read, so the rest of the screen makes room as long as one looks at it
      const [ex, ez] = [bx - m.x, bz - m.z]
      setHud({ reading: at.i === WORDS && hypot(ex, ez) < 13 && -sin(w) * ex - cos(w) * ez > 0.8 * hypot(ex, ez) })

      // ---------- what one could do from here
      own.length = 0
      const put = (what: string, name: string, hint: string, [x, z]: readonly number[]) => own.push({ id: what, name, hint, x, z, y: m.y })
      const ahead = (d: number): Point => [m.x - sin(w) * d, m.z - cos(w) * d]
      /** Somewhere on the table, from wherever one stands. */
      const near = (d: number): Point => { const k = max(0, off - d) / max(off, 0.1); return [m.x * k, m.z * k] }
      const say = (what: string) => BUILD.find((b) => b.id === what)!.say
      if (at.i >= 0) {
        const busy = !!holds || snowIn !== null
        if (fallen === 0) put('lid', 'The lid of a crate, from inside', 'E to push it open', [12, 60.4])
        if (reads) put('guide', ASIDES.sheet[0], 'E to put it back', ahead(1))
        else {
          if (at.i < OVER && !busy) put('guide', ASIDES.sheet[0], 'E to hold it up', [sx, sz])
          if (at.i === BUILDS) {
            if (holds) {
              const close = gaps.flatMap((o, i) => (o || hypot(gapAt(i).x - m.x, gapAt(i).z - m.z) > 8 ? [] : [i]))
              for (const i of close) put(`gap:${i}`, 'A gap for a wall', 'E to let it down', [gapAt(i).x, gapAt(i).z])
              if (!close.length) put('drop', say(holds), 'E to let go of it', ahead(1.5))
            } else if (snowIn !== null) {
              if (snowIn < SNOWS) put('heap', `Snow: ${snowIn} of ${SNOWS}`, 'E to put some in the kettle', SPOTS.heap); else put('stove', 'The stove', 'E to put the kettle on', SPOTS.stove)
            } else {
              for (const g of WALLS) if (!gaps.includes(g)) put(`wall:${g}`, say(g), 'E to lift it', loose.get(g) ?? lies(g))
              if (!has('heater')) put('heater', say('heater'), 'E to ask for two people', SPOTS.heater)
              if (!has('kettle')) put('kettle', 'The kettle', 'E to take it', SPOTS.kettle)
            }
          }
          if (at.i === PLACES && shows) for (const i of nextTo(places)) { const o = placeAt(i, 4.9); put(`place:${i}`, 'A place at the table', 'E to show them that it goes here', [o.x, o.z]) }
          if (at.i === PUSHES && off < 13 && !count?.failed) put('count', count ? COUNT[min(2, floor(count.t / BEAT))] : 'A table, in nine pieces', count ? 'E on three' : 'E to count to three', near(3))
          if (at.i === WAITS && !wait.sits && wait.t < GIVEN) put('sit', 'A crate', 'E to sit down, and wait', CRATE)
          if (at.i === UNFOLDS && !part) put('part', 'One part that is left over', 'E to see what it is', SPOTS.left)
          if (at.i === WORDS) for (const g of [0, 1, 2]) { const x = (g - 1) * CARD; const t = easel.rotation.y; put(`word:${g}`, tally(NOES, pick, 9), tally(NOES, pick, 9), [bx + cos(t) * x, bz - sin(t) * x]) }
          if (at.i === LIGHTS && !lay && off < 13) put('light', 'The lamp in the middle', 'E to ask for all nine', near(3))
          if (at.i === DIALS && twelve === null) { if (channel < 0) put('dial', 'A headset for the interpreter', 'E to put it on', [phones.root.position.x, phones.root.position.z]); else put('dial', `Channel ${channel + 1} of ${CHANNELS.length}`, 'E for the next one', ahead(2)) }
          if (at.i === BENCHES) put('bench', 'A crate next to Gus', 'E to sit down', SPOTS.bench)
          if (tonight()) put('tonight', 'The door of the hall', 'E to go in', [sin(doorOf(gaps)) * (ROUND + 1.6), cos(doorOf(gaps)) * (ROUND + 1.6)])
          if (at.i === SIGNS) put('sign', 'One sentence, in writing', 'E to hear what Giza has written', [sin(EMPTY_SEAT) * 3.4, cos(EMPTY_SEAT) * 3.4])
          // and somebody to talk to, unless there is something else to do just there
          if (!busy && !count && !(at.i === UNFOLDS && !part) && ![WORDS, DIALS, SIGNS].includes(at.i) && !tonight()) for (const a of nine) if (hypot(a.x - m.x, a.z - m.z) < 8 && a.id !== shows && !(shows && places.includes(a.id))) put(`who:${a.id}`, a.name, at.i === PLACES && !places.includes(a.id) ? 'E to ask them along' : 'E to talk', [a.x, a.z])
        }
      }
      first = false
    },
    dispose() {
      setHud({ reading: false })
      for (const n of lots) dropLot(n)
      for (const a of [...nine, gus]) a.p.dispose()
      for (const s of [originals, minutes, written, guide]) s.dispose()
      steam.dispose(); snow.dispose()
      warmth(0.3)
      scrap(root)
    },
  }
}
