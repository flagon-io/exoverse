/**
 * The big machine at the back of the lab: the Still, the ring that somebody began, six tubes that feed it with a desk of taps in front (tubes.ts), and the tarpaulin with NOT YET on it that
 * hangs over all of it. Next to it on the wall are the three lines from the thin spots, and what they have brought. Whatever runs into the ring once it is whole says where it goes: blue to the moon
 * and to what else blue knows, red Downstairs, a true color as far as it goes. Where exactly, one says on the map that opens as one walks in. What is no door comes out, does what it does, and is gone. It stays open until somebody turns the taps off.
 * The rules are in rules/lab/ring.ts and pipes.ts. All of it hangs on where the machine is in the plan.
 */
import * as T from 'three'
import { housing } from '@/scene/things/bluestone'
import { lacking, tellLoad } from '@/rules/things/goods'
import { rect, turned } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import type { Point } from '@/rules/home/plan'
import { body, type Site } from '@/rules/space/planets'
import { gap, whole } from '@/rules/lab/ring'
import { BOWL, CASK, DESK, FUNNEL_AT, STILL } from '@/rules/lab/machine'
import { holdsOn, leads, runs } from '@/rules/lab/pipes'
import { goes } from '@/rules/things/fluids'
import { LASTS, markOf, type ShadeId, SHADES } from '@/rules/things/palette'
import { FLAG, owned, past, QUESTS, stepOf, UNDER, wants } from '@/rules/story/story'
import { brought, THIN, type Thin } from '@/rules/story/taps'
import { note } from '@/state/game'
import { ASK, type Dial } from '@/game/dial'
import { RED, startFunnel } from './funnel'
import { buildHooks, buildRack, HOOKS, LINES } from './lines'
import { buildToys } from './splash'
import { startGold } from './gold'
import { buildTubes, riser } from './tubes'
import { fill, glass } from '@/state/palette'
import { DOWN } from '@/rules/places/downstairs'
import { ease, lamp, noise, paint, rad, run, tube } from './labkit'
import { still } from '@/scene/earth/land'
import type { How } from '@/game/portal'
import type { Corner, Solid } from '@/engine/paint/solid'
import { clock, deed, did, story } from '@/state/story'
import { bar, type Land, scrap, thing } from '@/scene/space/surface'
import { type Around, board, GOO, lit, pick, type Stage } from '@/game/places/towns'
import type { Bound } from '@/game/voyage'
import { Pile } from '@/scene/kit/kit'

const say = (text: string) => note(text, 'space')
const [NAVY, INK, STEEL, GRAY, GOLD, COPPER, CREAM, BLUE] = ['#3a4478', '#1d1a2e', '#aeb9c9', '#5f6a8a', '#e0a549', '#d07f4a', '#f1e6cf', '#4f9dff'].map(paint)
/** Of the ring: how high its middle is, how wide it is, and where on the plan of the machine it stands. */
const [RY, R, RZ] = [11, 9.6, -3.5]
/** On a plan that is turned: the wall next to the niche, where the three lines come down. */
const TAPS = { p: [-17.4, 9.7] as Point, turn: -28 }
const arc = (q: Solid, from: number, to: number, thick: number, color: T.Color) => q.add(new T.TorusGeometry(R, thick, 8, Math.max(3, Math.round((to - from) / 9)), rad(to - from)).rotateZ(rad(from)), color, 40)

// ---------- whether it is open ----------
/** What runs into it. It goes on running while one is on the other side. */
const flowing = () => runs(story(), glass())
/** Whether somebody is on their way back in through it, and not through the gate. */
let through = false
export const comesThrough = () => { const was = through; through = false; return was }
/** How far in front of the ring they stand that come out of it. */
const SHOW = 1.4
/** What it looks like, on both ends: blue, as everything that has a stone in it. */
const HUM = '#3f9dff'
/** The pipe from the funnel into the foot of the ring, corner by corner. */
const PIPE: Corner[] = [[FUNNEL_AT.u, 1, FUNNEL_AT.z], [-4.5, 1, FUNNEL_AT.z], [-4.5, 1, -2.4]]
/** Twelve lamps around a ring, which come on one after the other as it opens. */
function lamps() {
  const at = (i: number) => rad(90 - i * 30)
  const make = (c: string) => Array.from({ length: 12 }, (_, i) => lit((q) => q.add(new T.SphereGeometry(0.42, 10, 8).translate(Math.cos(at(i)) * R, Math.sin(at(i)) * R, 1.15), paint(c), 90)))
  const [on, off] = [make('#fff0a8'), make('#39484c')]
  const root = new T.Group().add(...on, ...off)
  return { root, show(share: number) { on.forEach((o, i) => { o.visible = i < Math.ceil(share * 12); off[i].visible = !o.visible }) } }
}
/** What one steps into, as wide as the frame is. */
export function sheet(r: number, tint: T.Color = BLUE) {
  const m = still(new T.ShaderMaterial({ uniforms: { time: { value: 0 }, tint: { value: tint.clone() } }, side: T.DoubleSide, vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: GOO }))
  return { o: new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), m), turn: (seconds: number) => void (m.uniforms.time.value += seconds), dye: (c: T.Color) => void m.uniforms.tint.value.copy(c) }
}
/** How many of the lines are connected, as far as the story knows. */
const opened = () => (past(story(), 'hatch') ? 3 : (story().at.hatch?.[3] ?? 0))
const reads = () => wants(story(), 'still:note')
/** Whether one of the lines has come this far. */
export const has = (k: Thin) => past(story(), 'fed') || !!story().taps[k]
export const bared = () => past(story(), 'hatch') || (story().at.hatch?.[1] ?? 0) > 0 || story().ring > 0

/** How high the cloth lies over what is under it. */
const over = (x: number) => (Math.abs(x) < 16.5 ? 19.8 + 3 * Math.sqrt(1 - (x / 16.5) ** 2) - Math.abs(Math.sin(x * 0.55)) * 0.7 : 2.5)
/** How far out the front of it hangs, t of the way down. */
const hung = (x: number, t: number) => RZ + 1.4 + (10.6 - Math.abs(x) * 0.12) * Math.min(1, t * 1.12) ** 0.8 + Math.sin(x * 1.5 + Math.sin(x * 0.4) * 2) * 0.55 * t + Math.sin(x * 0.62 + 1) * 0.5 * t
/** A word that somebody has painted on it, so that it goes along with every fold. */
function painted(word: string, high: number, x: number, y: number, lean: number) {
  const o = board(word, high, '#26357c', null, true)
  o.traverse((m) => {
    if (!(m instanceof T.Mesh)) return
    const { width, height } = (m.geometry as T.PlaneGeometry).parameters
    m.geometry.dispose()
    const g = new T.PlaneGeometry(width, height, 40, 12).rotateZ(lean)
    const at = g.getAttribute('position')
    for (let i = 0; i < at.count; i++) { const [u, v] = [at.getX(i) + x, at.getY(i) + y]; at.setXYZ(i, u, v, hung(u, Math.max(0, 1 - v / over(u)) ** (1 / 1.35)) + 0.22) }
    m.geometry = g
  })
  return o
}
/** Heavy cloth over all of it, in folds, and a little too long. */
function cloth() {
  const [across, down] = [90, 16]
  const g = new T.PlaneGeometry(1, 1, across, down)
  const at = g.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const [k, v] = [at.getX(i) + 0.5, 0.5 - at.getY(i)]
    const x = -16.4 + k * 32.8
    const h = over(x)
    // from behind the ring over its top, and down to the floor in front, out over the Still and the barrel
    const t = Math.max(0, (v - 0.14) / 0.86)
    const y = v < 0.14 ? h - (0.14 - v) * 14 : h * (1 - t ** 1.35)
    const out = v < 0.14 ? RZ - 2 + v * 24 : hung(x, t)
    at.setXYZ(i, x + Math.sin(y * 0.6 + x) * 0.12, Math.max(0.06, y), out)
  }
  g.computeVertexNormals()
  return g
}

export type Machine = ReturnType<typeof startMachine>
export function startMachine(s: Stage, item: Item, bank: Item, { go, eyes, sound, wanted }: Pick<Around, 'go' | 'eyes' | 'sound' | 'wanted'>) {
  const root = new T.Group()
  root.position.set(item.x, item.y, item.z)
  root.rotation.y = rad(-item.turn)
  s.root.add(root)
  const put = (p: Point): Point => turned(item.x, item.z, item.turn, p)
  const act = (u: number, v: number, r: number, hint: string | (() => string), what: () => void) => { const [x, z] = put([u, v]); s.act(x, z, r, hint, what, item.y); return s.acts[s.acts.length - 1] }
  const wall = (u: number, v: number, w: number, d: number, high: number, turn = 0) => { const [x, z] = put([u, v]); s.wall(x, z, w, d, high, item.turn + turn); return s.walls[s.walls.length - 1] }
  const paintwork = new Pile()
  /** What the tarpaulin hides, which isn't drawn as long as it does. */
  const [covered, hidden] = [new Pile(), new T.Group()]
  root.add(hidden)

  // ---------- what it stands on ----------
  paintwork.put((q) => {
    const [w, d] = [item.w + 1.6, item.d]
    const foot = (by: number): Point[] => [[-w / 2 + by, -d / 2 + by], [w / 2 - by, -d / 2 + by], [w / 2 - by, d / 2 - 1.2 - by], [w / 2 - 1.2 - by * 0.4, d / 2 - by], [-w / 2 + 1.2 + by * 0.4, d / 2 - by], [-w / 2 + by, d / 2 - 1.2 - by]]
    q.prism(foot(0), 0, 0.4, NAVY)
    q.prism(foot(0.5), 0.4, 0.55, paint('#7f8bc0'))
    // where one walks in
    q.flat(rect(-3, RZ + 1.4, 6, d / 2 - 0.5 - RZ - 1.4), () => 0.57, CREAM)
    for (const k of [-1, 1]) q.prism([[k * 5, RZ - 2], [k * 9.6, RZ - 2], [k * 8.4, RZ + 2], [k * 5, RZ + 2]], 0.55, 4.8, GRAY)
  })
  const [fx, fz] = put([0, 0])
  s.floors.push({ x: fx, z: fz, w: item.w - 1, d: item.d - 1, turn: item.turn, y: 0.55 })

  // ---------- the three lines, and where one takes what they have brought ----------
  // on the wall next to the niche, and never under the tarpaulin: each is lit once its line is there (lines.ts)
  wall(TAPS.p[0], TAPS.p[1], 4, 1.8, 6.4, TAPS.turn)
  const rack = new T.Group()
  rack.position.set(TAPS.p[0], 0, TAPS.p[1])
  rack.rotation.y = rad(-TAPS.turn)
  root.add(rack)
  const lines = buildRack(paintwork, rack, TAPS.p, TAPS.turn)
  const front = turned(TAPS.p[0], TAPS.p[1], TAPS.turn, [-0.6, 1.4])
  act(...front, 3.2, () => {
    if (!THIN.some(has)) return 'A cabinet for three lines. None of them is there yet'
    const got = tellLoad(Object.fromEntries(THIN.map((k) => [{ loud: 'fiber', wet: 'goo', hot: 'crystal' }[k], brought(story(), k, clock())]).filter(([, n]) => n)))
    return got ? `E: take what the lines have brought: ${got}` : 'The lines are still at it. Come back later'
  }, () => {
    const out = THIN.some(has) && deed({ do: 'drain' })
    if (!out) return sound.tock(0.3), say(THIN.some((k) => brought(story(), k, clock())) ? 'There is no room left in the drawers' : 'Nothing yet. It drips, and is sorry')
    sound.pour()
    say(`Into the drawers it goes: ${tellLoad(out.got ?? {})}`)
  })

  // ---------- the Still ----------
  const [SX, SZ, K] = [STILL.u, STILL.z, STILL.k]
  const still_ = new T.Group()
  still_.position.set(SX, 0.55, SZ)
  still_.scale.setScalar(K)
  hidden.add(still_)
  const pot = thing((q) => {
    q.add(new T.LatheGeometry(([[0, 1.6], [5.2, 1.6], [6.1, 2.6], [6.4, 4.6], [5.8, 7], [4.2, 9], [2.2, 10.6], [1.5, 12], [1.6, 13.4], [2.2, 14.6], [2, 16], [1, 17], [0, 17.2]] as const).map(([x, y]) => new T.Vector2(x, y)), 28), COPPER, 40)
    for (const [r, y] of [[6.35, 3.6], [6, 6.6], [1.75, 12.6]] as const) q.add(new T.TorusGeometry(r, 0.24, 6, 30).rotateX(Math.PI / 2).translate(0, y, 0), GOLD, 60)
    for (let i = 0; i < 16; i++) q.add(new T.SphereGeometry(0.17, 6, 5).translate(Math.cos(i * 0.3927) * 6.5, 4.8, Math.sin(i * 0.3927) * 6.5), GOLD, 90)
    q.add(new T.CylinderGeometry(7.2, 7.6, 1.2, 28).translate(0, 0.6, 0), GRAY, 30)
    for (let i = 0; i < 6; i++) q.prism(rect(Math.cos(i * 1.047) * 5.4 - 0.5, Math.sin(i * 1.047) * 5.4 - 0.5, 1, 1), 1.2, 2.6, INK)
  })
  still_.add(pot)
  covered.put((q) => {
    // straight up out of its top and along the back wall to the tubes (tubes.ts), and a little of it into a cask, by way of a coil
    run(q, riser([SX, 0.55 + 17 * K, SZ]), 0.4, COPPER, GOLD)
    const y = 0.55 + 14.4 * K
    run(q, [[SX + 0.6, y, SZ], [CASK.u, y, SZ], [CASK.u, y, CASK.z], [CASK.u, y - 0.9, CASK.z]], 0.2, COPPER, GOLD, false)
    q.add(tube(Array.from({ length: 33 }, (_, k): Corner => [CASK.u + Math.cos(k * 0.62) * 0.62, y - 0.9 - k * 0.09, CASK.z + Math.sin(k * 0.62) * 0.62]), 0.12, 7, 2), COPPER, 90)
    q.add(new T.CylinderGeometry(1.15, 1.05, 3, 20).translate(CASK.u, 2.05, CASK.z), paint('#a8623a'), 30)
    for (const at of [1.1, 3]) q.add(new T.TorusGeometry(1.12, 0.09, 6, 26).rotateX(Math.PI / 2).translate(CASK.u, at, CASK.z), STEEL, 60)
    // its tap reaches over the funnel
    bar(q, [CASK.u, 3.15, CASK.z + 1], [CASK.u, 3.15, FUNNEL_AT.z], 0.26, GOLD); bar(q, [CASK.u, 3.15, FUNNEL_AT.z], [CASK.u, 2.95, FUNNEL_AT.z], 0.24, GOLD); q.add(new T.TorusGeometry(0.22, 0.06, 6, 14).rotateX(Math.PI / 2).translate(CASK.u, 3.45, CASK.z + 1.7), GOLD, 60)
  })
  wall(SX, SZ, 6.8, 6.8, 9); wall(CASK.u, CASK.z, 2.4, 2.4, 4)
  // a round window, and something behind it that is not in a hurry
  const pane = (c: string) => lit((q) => q.add(new T.CylinderGeometry(1.5, 1.5, 0.3, 24).rotateX(Math.PI / 2 - 0.12).translate(0, 6.4, 6), paint(c), 60))
  const [dim, awake] = [pane('#3f7a45'), pane('#9dff6a')]
  still_.add(dim, awake, thing((q) => q.add(new T.TorusGeometry(1.6, 0.26, 8, 26).rotateX(-0.12).translate(0, 6.4, 6.15), GOLD, 60)))
  const bubbles = Array.from({ length: 6 }, (_, i) => { const o = lit((q) => q.add(new T.SphereGeometry(0.13 + (i % 3) * 0.05, 8, 6), paint('#eaffd6'), 90)); still_.add(o); return o })
  // two needles
  const needles = [-3.1, 3.1].map((x) => {
    still_.add(thing((q) => { q.add(new T.CylinderGeometry(0.95, 0.95, 0.4, 20).rotateX(Math.PI / 2).translate(x, 4.4, 5.9), GOLD, 40); q.add(new T.CylinderGeometry(0.8, 0.8, 0.1, 20).rotateX(Math.PI / 2).translate(x, 4.4, 6.12), CREAM, 40) }))
    const o = thing((q) => q.prism(rect(-0.06, -0.03, 0.12, 0.06), 0, 0.66, paint('#c8463a')))
    o.position.set(x, 4.4, 6.24)
    still_.add(o)
    return o
  })
  // the note, held by a strip of tape
  const paper = thing((q) => { q.prism(rect(-1.75, -0.03, 3.5, 0.06), 0, 2.1, CREAM); q.prism(rect(-0.5, 0, 1, 0.08), 1.9, 2.3, paint('#ffe9a8')) })
  paper.position.set(0, 2.1, 6.5)
  still_.add(paper)
  for (const [i, line] of ['DO NOT', 'DESCALE'].entries()) { const words = board(line, 1.02, '#26357c', null, true); words.position.set(0, 3.55 - i * 0.86, 6.66); still_.add(words) }
  const behind = [] as (typeof s.acts)[number][]
  const gold = startGold(s, { still: still_, put, spot: [SX, SZ + 4.6], pot: [SX, SZ], floor: item.y + 0.55, sound })
  let read = !reads() && opened() > 0
  behind.push(act(SX, SZ + 4.6, 4, () => (reads() ? 'E: read the note' : gold.hint() ?? 'The Still. It hums to itself'), () => {
    if (gold.press()) return
    if (reads()) { read = true; sound.tock(0.3); return void did('still:note') }
    say(opened() < 3 ? 'It would like its three lines connected. It can not say so' : pick(['It purrs when you lean on it', 'Warm. It smells of pennies, and a little of Thursday', 'You do not descale it', 'One of the needles waves at you. It is meant to do that']))
  }))

  // the funnel stands in the frame of the hall, as the story knows it, and not before one can get at it
  const funnel = () => startFunnel(s, { sound }, { first: () => { fill(['red']) }, wet: () => flowing() === 'red' })
  if (bared()) funnel()
  covered.put((q) => run(q, PIPE, 0.27, CREAM, INK))

  // ---------- the taps ----------
  const taps = buildTubes({ sound, eyes, root: s.root, hidden, bank, ring: put, say, alive: () => opened() === 3 })
  s.wall(bank.x, bank.z, bank.w, bank.d, bank.h, bank.turn)
  // one spot for all of them: which one is meant says where somebody looks
  for (const by of [-4, 0, 4]) { const [x, z] = turned(bank.x, bank.z, bank.turn, [by, DESK.z + 2.4]); s.act(x, z, 3.6, taps.hint, taps.press, bank.y) }

  // ---------- a plug, a valve and a switch, where the lines come down ----------
  const wide = new Set(Array.from({ length: opened() }, (_, i) => i))
  const hooks = buildHooks(covered, hidden, [SX, SZ], (i) => wide.has(i))
  for (const [i, [x, z]] of HOOKS.entries()) {
    const kind = THIN[i]
    wall(x, z, 0.6, 0.6, 5)
    const it = act(x, z + 0.4, 4.2, () => (wide.has(i) ? LINES[kind].done : LINES[kind].act), () => {
      if (wide.has(i)) return sound.tock(0.3), say('It would rather stay that way')
      if (!wants(story(), 'still:valve')) return sound.clang(4), say('It does not move. There is a note on the machine, which may be about that')
      wide.add(i)
      if (kind === 'wet') { sound.door(); s.later(0.5, () => sound.pour()) } else if (kind === 'hot') { sound.clang(9); s.later(0.3, () => sound.warp('charge')) } else { sound.tock(1); s.later(0.3, () => sound.beep(true)) }
      did('still:valve')
      if (wide.size === 3) s.later(1.1, () => { sound.purr(); sound.chime(true) })
    })
    behind.push(it)
    // one that is connected leaves the word to those that aren't
    s.turns.push(() => { it.r = wide.has(i) && wide.size < 3 ? 1.8 : 4.2 })
  }

  // ---------- the ring ----------
  const hoop = new T.Group()
  hoop.position.set(0, RY, RZ)
  hidden.add(hoop)
  for (const k of [-1, 1]) wall(k * 8.2, RZ, 4, 4, 9)
  const metal = paint('#8fa4b8')
  hoop.add(thing((q) => { arc(q, 60, 120, 1, metal); arc(q, 195, 345, 1, metal); for (const a of [60, 120, 195, 345]) q.add(new T.CylinderGeometry(1.25, 1.25, 0.7, 12).rotateZ(rad(a)).translate(Math.cos(rad(a)) * R, Math.sin(rad(a)) * R, 0), GOLD, 40) }))
  const GAPS = [[120, 195], [-15, 60]] as const
  const closed = GAPS.map(([a, b]) => thing((q) => { arc(q, a, b, 1, paint('#a4bacd')); for (let i = 1; i < 4; i++) { const m = rad(a + ((b - a) * i) / 4); q.add(new T.CylinderGeometry(1.14, 1.14, 0.4, 12).rotateZ(m).translate(Math.cos(m) * R, Math.sin(m) * R, 0), GOLD, 40) } }))
  // where something is missing one sees how it was meant: a thin wire
  const missing = GAPS.map(([a, b]) => thing((q) => arc(q, a, b, 0.09, GOLD)))
  hoop.add(...closed, ...missing)
  const lights = lamps()
  const goo = sheet(R - 0.7, paint(HUM))
  // at the top, what holds the stone. It is empty for a long time
  const crown = housing(1.5)
  crown.root.position.y = R + 0.5
  hoop.add(crown.root)
  hoop.add(lights.root, goo.o)
  // the dial on its post, to the right of whoever walks in
  const DIAL: Point = [5.2, 4.6]
  covered.put((q) => { q.prism(rect(-1.1, -0.8, 2.2, 1.6), 0.5, 3.4, GRAY); q.prism(rect(-1.5, -1.1, 3, 2.2), 3.4, 3.8, GOLD); bar(q, [0, 0.7, -0.8], [0.4, 0.7, -5.6], 0.3, INK) }, DIAL[0], 0, DIAL[1], -0.35)
  wall(...DIAL, 3, 2.2, 4.4, 20)
  const top = (o: T.Group) => { o.position.set(DIAL[0], 3.8, DIAL[1]); o.rotation.set(0.42, -0.35, 0, 'YXZ'); hidden.add(o); return o }
  const face = top(thing((q) => {
    q.add(new T.CylinderGeometry(1.4, 1.4, 0.35, 28).translate(0, 0.2, 0), STEEL, 30)
    q.add(new T.CylinderGeometry(1.2, 1.2, 0.12, 28).translate(0, 0.42, 0), INK, 30)
    for (let i = 0; i < 7; i++) { const a = i * 0.8976; const [x, z] = [Math.cos(a) * 0.86, Math.sin(a) * 0.86]; q.add(new T.CylinderGeometry(0.21, 0.21, 0.12, 12).translate(x, 0.52, z), i ? GRAY : BLUE, 40); if (i) q.line([x - 0.15, 0.62, z - 0.15], [x + 0.15, 0.62, z + 0.15]) }
    q.add(new T.SphereGeometry(0.26, 10, 8).translate(0, 0.54, 0), GOLD, 90)
  }))
  const bare = top(thing((q) => { for (const [i, c] of ['#d5402f', '#5cc8ff', '#ffb84a'].entries()) bar(q, [0, 0, 0], [(i - 1) * 0.5, 0.7 + i * 0.14, 0.3], 0.12, paint(c)) }))
  /** What closes the gap one stands at, or what that still takes. */
  const mend = (i: number) => {
    const g = gap(story())
    if (!g || story().ring !== i) return
    if (!deed({ do: 'fit', what: g.id })) {
      const more = tellLoad(lacking(owned(story()), g.cost))
      sound.tock(0.4)
      return say(!wants(story(), `ring:${g.id}`) ? 'The machine first. It is the one with the note on it' : more ? `Still missing: ${more}` : 'Not yet')
    }
    sound.clang(11)
    s.later(0.35, () => sound.clang(8))
    if (g.id === 'face') s.later(0.9, () => { sound.warp('charge'); s.later(0.8, () => sound.warp('drop')) })
  }
  const asks = (i: number) => () => { const g = gap(story()); if (!g) return ''; const more = tellLoad(lacking(owned(story()), g.cost)); return story().ring !== i ? `${i ? 'Another gap' : 'A gap'}. ${g.name} comes first` : `${g.name}: ${tellLoad(g.cost)}. ${more ? `Still missing: ${more}` : i === 2 ? 'E: put it in' : 'E: close it'}` }
  const spots = [-1, 1].map((k, i) => { const a = act(k * 3.6, RZ + 2.4, 4, asks(i), () => mend(i)); behind.push(a); return a })
  behind.push(act(DIAL[0], DIAL[1] + 1.4, 4.2, () => {
    if (gap(story())?.id === 'stone') return wants(story(), 'ring:stone') ? 'It opens, and falls shut. Two claws at the top, and nothing between them. E: the stone that is still whole' : 'It opens, and falls shut again'
    if (!whole(story())) return asks(2)()
    return flowing() ? 'E: shut it, with all of its taps' : 'E: dial the moon'
  }, () => {
    if (gap(story())?.id === 'stone') {
      if (!deed({ do: 'fit', what: 'stone' })) return sound.tock(0.4), say('It falls shut again. It would like something between its claws')
      sound.clang(6)
      return s.later(0.5, () => { sound.sing(98, 5, 0.6); sound.sing(147, 4, 0.35) })
    }
    if (!whole(story())) return mend(2)
    if (flowing()) return fill([]), say('It shuts. It would have waited')
    fill(['blue'])
  }))

  // ---------- the tarpaulin ----------
  const heap = thing((q) => { for (let i = 0; i < 9; i++) q.add(new T.SphereGeometry(1, 10, 7).scale(2.4 - noise(i) * 0.7, 0.7 + (i % 3) * 0.3, 1.3).translate(-3.2 + (i % 5) * 1.6, 0.4 + (i > 4 ? 0.7 : 0), noise(i + 9) * 1.4), paint(i % 2 ? '#c79c50' : '#d8b066'), 30) })
  heap.position.set(18.2, 0, 8.6)
  heap.rotation.y = -0.5
  root.add(heap)
  let falls = bared() ? 2 : 0
  heap.visible = falls > 0
  if (!falls) {
    // nothing under it can be pressed
    for (const a of behind) s.acts.splice(s.acts.indexOf(a), 1)
    const hangs = new T.Group().add(thing((q) => q.add(cloth(), paint('#dcb468'), 42)))
    hangs.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true })
    for (const [i, word] of ['NOT', 'YET'].entries()) hangs.add(painted(word, 6.4, i ? 0.6 : -0.7, i ? 9.4 : 14.6, i ? 0.03 : -0.05))
    // a rope around it, for good measure
    hangs.add(thing((q) => q.add(tube(Array.from({ length: 90 }, (_, i): Corner => { const x = -16 + i * 0.36; const y = 3.2 + Math.sin(i * 0.17) * 0.14; return [x, y, hung(x, Math.max(0, 1 - y / over(x)) ** (1 / 1.35)) + 0.16] }), 0.13, 6, 2), paint('#efe2c8'), 90)))
    root.add(hangs)
    const block = wall(0, 1, 33, 14.4, 22)
    const it = act(-1, item.d / 2 + 2.4, 9.5, () => (wants(story(), 'tarp') ? 'A tarpaulin. E to pull it off' : 'A tarpaulin. E to read what it says'), () => {
      if (falls) return
      if (!wants(story(), 'tarp')) { sound.tock(0.3); return wants(story(), 'tarp:read') ? void did('tarp:read') : say('It still says NOT YET') }
      falls = 0.001
      hidden.visible = true
      sound.scratch()
      s.later(0.5, () => sound.thump(8))
      did('tarp')
    })
    s.turns.push((dt) => {
      if (!falls || falls >= 2) return
      falls = Math.min(2, falls + dt * 1.1)
      const k = Math.min(1, falls)
      // it thinks about it, and then all of it comes at once
      const e = k * k * k
      hangs.scale.set(1 - e * 0.55, Math.max(0.03, 1 - e), 1 + e * 0.25)
      hangs.position.set(-e * 9, 0, e * 4)
      hangs.rotation.z = Math.sin(k * 9) * 0.02 * (1 - k)
      if (falls < 1) return
      falls = 2
      scrap(hangs)
      heap.visible = true
      s.walls.splice(s.walls.indexOf(block), 1)
      s.acts.splice(s.acts.indexOf(it), 1)
      s.acts.push(...behind)
      funnel()
    })
  }

  paintwork.build(root)
  covered.build(hidden)
  hidden.visible = falls > 0
  root.traverse((c) => { if (c instanceof T.Mesh && !(c.material as T.MeshBasicMaterial).isMeshBasicMaterial && !(c.material as T.ShaderMaterial).isShaderMaterial) c.castShadow = c.receiveShadow = true })

  // ---------- all of it, moving ----------
  let [warm, gone] = [opened() === 3 ? 1 : 0, false]
  /** What is in the ring, how far it is open, and for how long. */
  let [dyed, grown, since] = [flowing(), flowing() ? 1 : 0, 0]
  const tint = (id: ShadeId) => (id === 'blue' ? HUM : id === 'red' ? RED : SHADES[id].color)
  if (dyed) goo.dye(paint(tint(dyed)))
  // what isn't a door comes out of it, and has the five from the range do what it does. They are borrowed
  const stage = new T.Group()
  hidden.add(stage)
  const toys = buildToys(stage)
  const wet = lamp('#ffffff')
  const puddle = new T.Mesh(new T.ShapeGeometry(new T.Shape(Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * Math.PI * 2; const l = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 5 + 2); return new T.Vector2(Math.cos(a) * l * 4.6, Math.sin(a) * l * 1.6) }))).rotateX(-Math.PI / 2), wet)
  puddle.position.set(0, 0.6, SHOW)
  stage.add(puddle)
  let [plays, played, out] = [null as ShadeId | null, 0, 0]
  /** Something new runs in. */
  function begins(id: ShadeId) {
    since = 0
    if (leads(id)) { deed({ do: 'dial' }); sound.warp('charge'); s.later(0.5, () => sound.warp('jump')); return }
    ;[plays, played] = [id, 0]
    wet.color.set(SHADES[id].color)
    sound.goo('splat')
    s.later(0.4, () => { if (id === 'mud') sound.mumble(true); else sound.chime(false) })
    say(`${SHADES[id].name}. ${SHADES[id].does}`)
    did(markOf(id))
  }
  /** What it asks of whoever walks in. */
  const asks_ = (id: ShadeId): Dial => {
    const f = id === 'true-green' ? 'green' : id === 'true-purple' ? 'purple' : null
    const moon = (d: Dial) => typeof d.to === 'object' && 'out' in d.to && d.to.out.space === FLAG.space
    return {
      ...ASK, name: 'The ring', free: true, ...(!f && { known: [{ name: 'The moon', reach: null, to: { out: FLAG } }] }),
      no: (d) => (!d.reach || (f ? goes(f, story().kit, d.reach) : moon(d)) ? null : f ? `${SHADES[id].name} doesn’t go that far` : 'Blue goes to the moon from here, home, and to every gate that has stamped you. No further'),
    }
  }
  s.hints.push(() => {
    const me = eyes()
    const [u, v] = turned(0, 0, -item.turn, [me.x - item.x, me.z - item.z])
    if (!dyed || grown < 1 || Math.abs(u) > 5 || v < RZ || v > 6) return null
    const to = leads(dyed)
    return to === 'downstairs' ? 'The ring. Walk in: Downstairs' : to ? 'The ring. Walk in, and say where to' : null
  })
  const step = () => stepOf(story(), QUESTS.find((o) => o.id === 'hatch')!).i
  if (!read && step() === 2) s.later(2.5, () => sound.purr())
  return {
    /** Where one stands for what a quest wants of it. */
    asked(on: string): Point {
      if (!bared()) return put([0, item.d / 2 + 4.6])
      if (on === 'drained') return put(front)
      if (on === 'still:valve') { const v = HOOKS.find((_, i) => !wide.has(i)) ?? HOOKS[0]; return put([v[0], v[1] + 1.8]) }
      if (on === 'ring:left' || on === 'ring:right') return put([on === 'ring:left' ? -3.6 : 3.6, RZ + 2.8])
      if (on === 'ring:face' || on === 'ring:dial') return put([DIAL[0], DIAL[1] + 1.8])
      if (on === 'land:downstairs') return flowing() === 'red' ? put([0, RZ + 2.8]) : put([DESK.u - 2, DESK.z + 2.4])
      if (on.startsWith('mix:')) return put([DESK.u, DESK.z + 2.6])
      return put([SX, SZ + 5.2])
    },
    /** How warm the Still is, and whether the ring is open: for the light in here. */
    warm: () => warm,
    dim: gold.dim,
    tick(dt: number, t: number, lamps_: number) {
      const lively = wide.size === 3 || opened() === 3
      warm = ease(warm, lively ? 1 : 0, 1.6, dt)
      lines.tick(t, has, lamps_ > 0.5, (k) => (has(k) ? Math.min(1, brought(story(), k, clock()) / 8) : 0))
      hooks.tick(dt)
      taps.tick(dt, t)
      gold.tick(dt, t)
      awake.visible = warm > 0.5
      dim.visible = !awake.visible
      pot.scale.set(1 + Math.sin(t * 2.1) * 0.006, 1 + Math.sin(t * 2.1 + 1) * 0.008, 1 + Math.sin(t * 2.1) * 0.006)
      bubbles.forEach((b, i) => { const k = (t * (lively ? 0.42 : 0.12) + i * 0.29) % 1; b.position.set(Math.sin(i * 2.4) * 0.8, 5.3 + k * 2.2, 6.32 - k * 0.24); b.visible = Math.hypot(b.position.x, b.position.y - 6.4) < 1.25 })
      needles.forEach((n, i) => (n.rotation.z = 1.9 - warm * 2.6 + Math.sin(t * (7 + i * 2)) * 0.07))
      const built = story().ring
      closed.forEach((o, i) => { o.visible = built > i; missing[i].visible = !o.visible })
      face.visible = built > 2
      bare.visible = !face.visible
      spots.forEach((p, i) => (p.r = built > i ? 0 : 4))
      lights.root.visible = built > 2
      crown.stone.visible = built > 3
      // it falls shut before it opens in another color
      const id = flowing()
      grown = Math.max(0, Math.min(1, grown + (id && dyed === id ? dt * 1.6 : -dt * 2.4)))
      if (!grown && dyed !== id) {
        if (dyed && !id && holdsOn(dyed)) sound.warp('drop')
        dyed = id
        if (id) goo.dye(paint(tint(id))), begins(id)
      }
      if (dyed === id && id) since += dt
      // what is no door coughs after a while, and all of its taps fall shut
      if (id && dyed === id && !holdsOn(id) && since > LASTS - 0.7) sound.goo('pop'), fill([])
      if (plays && (played += dt) > LASTS) plays = null
      // turned off, or another one after it: they go back in at once
      out = ease(out, plays && (plays === id || !id) && played < LASTS - 0.5 ? 1 : 0, 6, dt)
      stage.visible = out > 0.02
      if (stage.visible) {
        toys.show(plays, played, 0.6, 0, 0.92)
        // out of the middle of the ring, and to the ground in front of it
        toys.all.forEach((o) => { o.position.set(o.position.x * out, 8 + (o.position.y - 8) * out, RZ + (o.position.z + SHOW - RZ) * out); o.scale.multiplyScalar(Math.max(0.01, out)) })
        puddle.scale.setScalar(Math.max(0.01, out))
      }
      lights.show(grown)
      goo.o.visible = grown > 0
      const shy = dyed && !holdsOn(dyed) ? 1 + 0.045 * Math.sin(t * 11) + 0.03 * Math.sin(t * 17) - 0.05 : 1
      goo.o.scale.setScalar(grown * shy || 0.001)
      goo.turn(dt)
      const me = eyes()
      const [u, v] = turned(0, 0, -item.turn, [me.x - item.x, me.z - item.z])
      const to = leads(dyed)
      const in_ = me.afoot && Math.abs(u) < 6 && Math.abs(v - RZ) < 1.6
      // whoever has gone nowhere, and steps back out, can walk in again
      if (!in_) gone = false
      if (to && grown === 1 && !gone && in_) {
        gone = true
        if (to === 'downstairs') go({ space: DOWN.space, site: DOWN.site }, { tint: RED, inside: true })
        else wanted?.(to === 'moon' ? HUM : SHADES[dyed!].color, asks_(dyed!))
      }
    },
    /** Where one stands who has come back through the ring, and which way they look. */
    back: () => { const [x, z] = put([0, RZ + 4]); return { x, z, yaw: Math.PI - rad(item.turn) } },
  }
}
/** Where the funnel is in the hall, for a machine that stands there. */
export const funnelOf = (i: Item): Point => turned(i.x, i.z, i.turn, [FUNNEL_AT.u, FUNNEL_AT.z])
/** And where one stands at the round glass, in which colors meet. */
export const bowlOf = (i: Item): Point => turned(i.x, i.z, i.turn, [BOWL.u, DESK.z + 2])

/** The other end, as long as it is open: the same ring on whatever ground it has found, behind whoever comes out of it. */
export function startFarEnd(scene: T.Object3D, site: Site, land: Land, [x, z]: Point, go: (to: Bound, how?: How) => void) {
  if (site.id !== FLAG.site || flowing() !== 'blue' || body(site.on).pocket) return null
  const root = new T.Group()
  const metal = paint('#8fa4b8')
  root.add(thing((q) => { arc(q, 0, 360, 1, metal); for (let i = 0; i < 8; i++) q.add(new T.CylinderGeometry(1.2, 1.2, 0.6, 12).rotateZ(rad(i * 45 + 22)).translate(Math.cos(rad(i * 45 + 22)) * R, Math.sin(rad(i * 45 + 22)) * R, 0), GOLD, 40) }))
  root.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true })
  const [lights, goo] = [lamps(), sheet(R - 0.7, paint(HUM))]
  // its lamps look at whoever has just stepped out
  lights.root.rotation.y = Math.PI
  const crown = housing(1.5)
  crown.root.position.y = R + 0.5
  root.add(lights.root, goo.o, crown.root)
  root.position.set(x, land.height(x, z) + R - 1.6, z)
  scene.add(root)
  lights.show(1)
  let [near, gone] = [false, false]
  return {
    at: (): Point | null => [x, z],
    tick(mx: number, mz: number, seconds: number, afoot: boolean) {
      goo.turn(seconds)
      near = afoot && Math.hypot(mx - x, mz - z) < 15
      if (!gone && afoot && Math.abs(mx - x) < 6 && Math.abs(mz - z) < 1.6) { gone = through = true; go(UNDER, { tint: HUM, inside: true }) }
    },
    hint: () => (near ? 'Your ring. Walk in to get back to the lab' : null),
    dispose: () => scrap(root),
  }
}

