/**
 * The watch of Umbra: a stair along which the old volumes of the log stand, the top of the wall behind the castle, and a room that hangs over
 * the moat. On one side of it is the gate that they were told to hold. On the other is a window, and everybody stands at the window.
 */
import { serverNow } from '@/rules/base/clock'
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { body, daysAt } from '@/rules/space/planets'
import { noonOver, noonWay, overTheWall, turnsIn } from '@/rules/story/watch'
import { made } from '@/engine/paint/finishes'
import { note } from '@/state/game'
import { globeOf } from '@/scene/earth/globe'
import { still } from '@/scene/earth/land'
import { wedges } from '@/engine/paint/masonry'
import { pose, type Pose } from '@/scene/people/species/knight'
import { been } from '@/rules/story/evening'
import { relieved } from './relieved'
import { speak, story } from '@/state/story'
import { bar, ring, thing } from '@/scene/space/surface'
import { type Around, board, lit, pick, type Stage } from './towns'

const paint = (c: string) => new T.Color(c)
const [STONE, DARK, LIGHT, GOLD, RUST, INK, CREAM, PAPER, BLUE] = ['#94705a', '#57393a', '#b98f6f', '#ffd23f', '#b8401f', '#2a1420', '#fff3d6', '#ffe0a0', '#2f3f7a'].map(paint)
const BINDINGS = ['#7a3d3a', '#3f5a6e', '#8a6a3a', '#5a4a6e', '#4f6a4a', '#9c5f3c'].map(paint)
const say = (text: string) => note(text, 'space')

/** Lines out of volumes that nobody has opened for a while. What they saw, and nothing that they did. */
const OLD = [
  '“One of them has thrown a stick, and a wolf has brought it back. Both looked surprised”',
  '“One of them is painting a bull on the wall of a cave, by lamplight. It is a very good bull. There is nobody else in there”',
  '“Ice again. The lights have moved south. Still lit”',
  '“They have put grain into the ground on purpose. We thought that they had dropped it”',
  '“Four boats have gone out where there is no land. It was a long night on the wall. There is land”',
  '“One of them has made a noise with a hollow bone, and the others sat down again. They had been about to leave”',
]

/** H: how high the wall is. KEEP: where the castle stands. book: what one can do at the log. Gives back who writes it, and how the watch cheers. */
export function watchRoom(s: Stage, { sound, eyes }: Around, { KEEP, H, book }: { KEEP: number; H: number; book: { hint: () => string; do: () => void } }) {
  /** The wall behind the castle, from its face to the inside to the one over the moat, and how far the room hangs out over that. */
  const [IN, OUT, HANG] = [KEEP - 14, KEEP - 22, KEEP - 37]
  /** Half as wide as the room is, how high its roof begins, and half as wide as the window is, from sill to lintel. */
  const [W, TOP, V, SILL, LINTEL] = [27, H + 18, 13, H + 3.3, H + 14]
  const [WALL, RIM] = (['#6d5055', '#94705a'] as const).map((c) => made('ashlar', c, { size: 2, wear: 2 }))
  const [BARE, PALE, FLAGS, CUT] = [made('ashlar', '#7d5c58', { size: 2, wear: 2 }), made('plaster', LIGHT), made('ashlar', '#a07c62', { size: 1.5, wear: 2 }), made('plaster', STONE)]
  const [WOOD, OAK] = [made('wood', '#7a4a34', { wear: 2 }), made('wood', '#8c5a3e', { wear: 2 })]
  // a slope that is none: a floor that has one is only a floor to whoever is up there. They overlap a little, or there would be a crack between two of them
  const flat = (x: number, z: number, w: number, d: number, y: number) => void s.floors.push({ x, z, w: w + 0.8, d: d + 0.8, y, turn: 0, slope: 1e-5 })

  // ---------- the stair ----------
  const [LEFT, RIGHT, SHELF, LOW, HIGH] = [66, 80, 77.4, KEEP + 62, KEEP - 2]
  const STEPS = 32
  const [deep, rise] = [(LOW - HIGH) / STEPS, H / STEPS]
  s.put(thing((q) => {
    for (let i = 0; i < STEPS; i++) {
      const [z, y] = [LOW - (i + 1) * deep, (i + 1) * rise]
      q.prism(rect(LEFT, z, RIGHT - LEFT, deep), 0, y, FLAGS, WALL)
      // a low wall towards the castle, so that nobody walks off it with their nose in a book
      q.prism(rect(LEFT - 0.6, z, 1.3, deep), i ? y - rise * 2 : 0, y + 2.6, PALE, CUT)
      // three shelves of them along every step, a century each, with their backs to whoever comes by
      q.prism(rect(SHELF + 1.7, z, RIGHT - SHELF - 1.7, deep), y, y + 8.6, WOOD)
      for (const k of [0, 2.8, 5.6, 8.4]) q.prism(rect(SHELF, z, 1.8, deep), y + k, y + k + 0.2, OAK)
      if (i % 2) q.prism(rect(SHELF, z, 1.8, 0.24), y, y + 8.6, WOOD)
      for (const [k, low] of [0.2, 3, 5.8].entries()) for (let u = i % 2 ? 0.3 : 0.06, n = i * 3 + k * 2; u < deep - 0.5; n++) {
        const [w, h] = [0.48 + s.roll() * 0.14, 1.75 + s.roll() * 0.6]
        // here and there somebody has taken one out, and is still reading it
        if (s.roll() > 0.06) { q.prism(rect(SHELF + 0.24, z + u, 1.4, w), y + low, y + low + h, BINDINGS[(n * 5 + i) % 6]); q.prism(rect(SHELF + 0.2, z + u + 0.04, 0.06, w - 0.08), y + low + h * 0.62, y + low + h * 0.62 + 0.18, GOLD, GOLD, false) }
        u += w + 0.03
      }
    }
    // the first steps of whoever is on the way up, and the landing
    q.prism(rect(LEFT, IN, RIGHT - LEFT, HIGH - IN), 0, H, FLAGS, WALL)
    q.prism(rect(LEFT - 0.6, IN, 1.3, HIGH - IN), H, H + 2.6, PALE, CUT)
    // the walk along the top, with teeth towards the moat
    q.flat(rect(W, OUT + 0.2, RIGHT - W, IN - OUT - 0.2), () => H + 0.06, FLAGS)
    q.prism(rect(W, OUT - 0.4, RIGHT - W, 1.4), H, H + 2.6, PALE, CUT)
    for (let x = W + 2; x < 72; x += 5) q.prism(rect(x, OUT - 0.4, 2.6, 1.4), H + 2.6, H + 5, PALE, CUT)
    q.prism(rect(47, IN - 0.7, LEFT - 47, 1.3), H, H + 2.6, PALE, CUT)
  }), 0, 0)
  s.floors.push({ x: (LEFT + RIGHT) / 2, z: (LOW + HIGH) / 2, w: RIGHT - LEFT, d: LOW - HIGH, y: H / 2, turn: 0, slope: -H / (LOW - HIGH) })
  flat((LEFT + RIGHT) / 2, (IN + HIGH) / 2, RIGHT - LEFT, HIGH - IN, H)
  flat(0, (IN + OUT) / 2, 160, IN - OUT, H)
  // its side is a wall to whoever stands in front of it, and none to whoever is on it
  for (let i = 0; i < 16; i++) {
    const [z, y] = [LOW - (i + 0.5) * deep * 2, i * rise * 2]
    if (i) s.wall((LEFT + RIGHT) / 2, z, RIGHT - LEFT, deep * 2, y - 0.8)
    s.wall(LEFT, z, 1.2, deep * 2, y + 4.6)
    s.wall((SHELF + RIGHT) / 2 + 0.2, z, RIGHT - SHELF, deep * 2, y + 11)
  }
  s.wall((LEFT + RIGHT) / 2, (IN + HIGH) / 2, RIGHT - LEFT, HIGH - IN, H - 0.8)
  s.wall(LEFT, (IN + HIGH) / 2, 1.2, HIGH - IN, H + 2.6)
  s.wall((47 + LEFT) / 2, IN, LEFT - 47, 1.3, H + 2.6)
  s.wall((W + RIGHT) / 2, OUT, RIGHT - W, 1.4, H + 4)
  s.put(board('TO THE WATCH', 1.5, '#2a1420', '#ffd23f'), LEFT - 6, LOW + 3, 0, 0, 7.4)
  s.put(thing((q) => { for (const k of [-3, 3]) bar(q, [k, 0, 0], [k, 6.8, 0], 0.4, WOOD) }), LEFT - 6, LOW + 2.7, 0, 1)
  s.put(board('THE LOG. A VOLUME FOR EVERY CENTURY', 0.9, '#fff3d6', '#2a1420'), (LEFT + RIGHT) / 2, LOW + 0.4, 0, 0, 11)
  s.put(thing((q) => { for (const k of [-1, 1]) q.prism(rect(k * 7 - 0.4, 0, 0.8, 0.8), 0, 12.2, PALE, CUT); q.prism(rect(-7.4, 0, 14.8, 0.8), 12.2, 13, PALE, CUT) }), (LEFT + RIGHT) / 2, LOW)
  for (const u of [0.28, 0.7]) s.act(SHELF - 2, LOW - (LOW - HIGH) * u, 5, 'E: pull out a volume', () => { sound.tock(0.4); say(pick(OLD)) })

  // ---------- the room ----------
  const DOOR = { z: (IN + OUT) / 2, half: 3.6, high: H + 10 }
  s.put(thing((q) => {
    // what carries it: arms of stone out of the wall, over the fire
    q.prism(rect(-W - 1.2, HANG - 1.2, W * 2 + 2.4, OUT - HANG + 1.2), H - 2.4, H, FLAGS, RIM)
    for (let x = -W + 3; x <= W - 3; x += 8) for (let k = 0; k < 4; k++) q.prism(rect(x - 1.1, OUT - 3.6 * (k + 1), 2.2, 3.6 * (k + 1)), H - 2.4 - (4 - k) * 2.6, H - 2.4 - (3 - k) * 2.6, CUT)
    q.flat(rect(-W, HANG, W * 2, IN - HANG), () => H + 0.05, FLAGS)
    // the side over the moat, with the window in it
    for (const k of [-1, 1]) {
      q.prism(rect(k > 0 ? V : -W - 1.2, HANG - 1.2, W + 1.2 - V, 2), H, TOP, RIM, BARE)
      q.prism(rect(k * (V + 0.8) - 0.9, HANG - 1.5, 1.8, 2.9), H, LINTEL + 0.6, PALE, CUT)
    }
    q.prism(rect(-V, HANG - 1.2, V * 2, 2), H, SILL - 0.4, RIM, BARE); q.prism(rect(-V - 1.6, HANG - 1.6, V * 2 + 3.2, 3), SILL - 0.4, SILL, PALE, CUT)
    q.prism(rect(-V, HANG - 1.2, V * 2, 2), LINTEL, TOP, RIM, BARE); q.prism(rect(-V - 2, HANG - 1.6, V * 2 + 4, 2.9), LINTEL, LINTEL + 1.2, PALE, CUT)
    // both ends of it, one of them with the way in
    q.prism(rect(-W - 1.2, HANG + 0.8, 1.8, IN - HANG - 0.8), H, TOP, RIM, BARE)
    q.prism(rect(W - 0.6, HANG + 0.8, 1.8, DOOR.z - DOOR.half - HANG - 0.8), H, TOP, RIM, BARE); q.prism(rect(W - 0.6, DOOR.z + DOOR.half, 1.8, IN - DOOR.z - DOOR.half), H, TOP, RIM, BARE)
    q.prism(rect(W - 0.6, DOOR.z - DOOR.half, 1.8, DOOR.half * 2), DOOR.high, TOP, RIM, BARE); q.prism(rect(W - 0.9, DOOR.z - DOOR.half - 0.4, 2.4, DOOR.half * 2 + 0.8), DOOR.high, DOOR.high + 1, PALE, CUT)
    // beams, and a roof that leans on the castle
    for (let x = -W + 4; x < W; x += 9.2) q.prism(rect(x - 0.6, HANG, 1.2, IN - HANG), TOP - 1.6, TOP - 0.4, WOOD)
    q.flat(rect(-W, HANG, W * 2, IN - HANG), () => TOP - 0.3, OAK, true)
    const [a, b]: [[number, number], [number, number]] = [[HANG - 3, TOP - 0.8], [IN, TOP + 9]]
    const slates = made('scales', '#40304a', { size: 2, wear: 2 })
    const p: [number, number, number][] = [[-W - 2.4, a[1], a[0]], [W + 2.4, a[1], a[0]], [W + 2.4, b[1], b[0]], [-W - 2.4, b[1], b[0]]]
    q.triangles([p[0], p[1], p[2], p[0], p[2], p[3]], slates); q.line(...p, p[0])
    for (const k of [-1, 1]) { const x = k * (W + 1.2); q.triangles([[x, TOP, HANG - 1.2], [x, TOP, IN], [x, TOP + 8.6, IN]], WALL); q.line([x, TOP, HANG - 1.2], [x, TOP, IN], [x, TOP + 8.6, IN], [x, TOP, HANG - 1.2]) }
    // the shutters. They were closed once, for seventy years
    for (const k of [-1, 1]) {
      for (let i = 0; i < 6; i++) q.prism(rect(k * (V + 2 + i * 1.86) - (k < 0 ? 1.76 : 0), HANG + 0.95, 1.76, 0.34), H + 3, LINTEL + 0.2, i % 2 ? OAK : WOOD)
      for (const y of [H + 4.6, LINTEL - 2.2]) q.prism(rect(k > 0 ? V + 2 : -V - 13, HANG + 1.28, 11, 0.24), y, y + 0.8, DARK)
    }
  }), 0, 0)
  flat(0, (OUT + HANG) / 2, W * 2, OUT - HANG, H)
  for (const k of [-1, 1]) s.wall(k * (V + W) / 2, HANG, W - V, 3.4, TOP, 0, H - 2)
  s.wall(0, HANG - 0.2, V * 2, 2.8, SILL, 0, H - 2)
  s.wall(-W, (IN + HANG) / 2, 1.8, IN - HANG, TOP, 0, H - 2)
  s.wall(W, (HANG + DOOR.z - DOOR.half) / 2, 1.8, DOOR.z - DOOR.half - HANG, TOP, 0, H - 2)
  s.wall(W, IN - 0.2, 1.8, 0.8, TOP, 0, H - 2)
  s.lamp(0, H + 13, (IN + HANG) / 2, '#ffd9a0', 46, 1.1)

  // ---------- the gate ----------
  // as it has been since the war. The guard have their backs to it, which is not what it says on the paper
  const [ARCH, R, ON] = [H + 8.2, 7, IN - 4]
  /** Whether it has been opened, from the other side. */
  const free = been(story(), 'chair')
  /** So that one can still read the order, next to a gate that stands open. */
  const aside = free ? -4.4 : 0
  s.put(thing((q) => {
    q.prism(rect(-10.4, ON, 20.8, IN - ON), H, TOP, RIM, BARE)
    for (const k of [-1, 1]) { q.prism(rect(k * 7.75 - 0.95, ON - 1.9, 1.9, 1.9), H, ARCH, PALE, CUT); q.prism(rect(k * 7.75 - 1.2, ON - 2.2, 2.4, 2.2), H, H + 1.1, PALE); q.prism(rect(k * 7.75 - 1.2, ON - 2.2, 2.4, 2.2), ARCH - 0.8, ARCH, PALE) }
    wedges(q, 0, ARCH, ON - 0.2, R, 1.9, -1.7, 15, [PALE, CUT])
    q.prism(rect(-R, ON - 0.3, R * 2, 0.3), H, ARCH, INK); q.triangles(ring(24, R - 0.02, 0).slice(0, 13).flatMap(([x, y], i, all): [number, number, number][] => i ? [[0, ARCH, ON - 0.3], [all[i - 1][0], ARCH + all[i - 1][1], ON - 0.3], [x, ARCH + y, ON - 0.3]] : []), INK)
    if (!free) {
      for (let i = 0; i < 10; i++) { const x = -6.3 + i * 1.4; q.prism(rect(x - 0.65, ON - 0.9, 1.3, 0.6), H + 0.35, ARCH + Math.sqrt(Math.max(0, R * R - (Math.abs(x) + 0.6) ** 2)) - 0.1, i % 2 ? WOOD : OAK) }
      for (const [y, w] of [[H + 2.4, 13.6], [H + 6.4, 13.6], [H + 11.4, 11.6]]) { q.prism(rect(-w / 2, ON - 1.25, w, 0.4), y, y + 1.1, DARK); for (let x = -w / 2 + 0.8; x < w / 2; x += 1.5) q.add(new T.SphereGeometry(0.2, 8, 6).translate(x, y + 0.55, ON - 1.28), LIGHT, 60) }
      // three beams across it, and a lock with nothing in it
      q.prism(rect(-8.4, ON - 2.7, 16.8, 0.9), H + 4.2, H + 5.3, WOOD); for (const k of [-1, 1]) q.prism(rect(k * 8.2 - 0.35, ON - 2.9, 0.7, 2.9), H + 3.9, H + 4.6, INK)
      q.prism(rect(-0.9, ON - 1.7, 1.8, 0.5), H + 7.9, H + 10.2, GOLD); q.prism(rect(-0.16, ON - 1.76, 0.32, 0.1), H + 8.5, H + 9.3, INK)
    }
    // the order, as it was put up
    q.prism(rect(aside - 19.4, IN - 0.35, 8, 0.3), H + 8.2, H + 13, PAPER)
  }), 0, 0)
  for (const [text, y, high] of [['HOLD', H + 11.4, 1.9], ['THE GATE', H + 9.6, 1.9]] as const) s.put(board(text, high, '#2a1420', null), aside - 15.4, IN - 0.45, Math.PI, 0, y)
  // what shows under it is as thin as a line
  if (free) relieved(s, sound, { H, ARCH, R, ON, HANG })
  else s.put(lit((q) => q.prism(rect(-R + 0.4, ON - 0.95, R * 2 - 0.8, 0.12), H + 0.06, H + 0.3, paint('#c9f6ff'))), 0, 0)
  s.wall(0, IN - 3.4, 20.8, 7, TOP, 0, H - 2)
  if (!free) s.act(0, ON - 4.6, 5, 'E: put an ear to the gate', () => {
    looks = 3
    sound.sing(41, 3.2, 1.6)
    s.later(0.4, () => say(pick(['It hums, so low that one has it in one’s feet and not in one’s ears. None of the others that you have met was this loud', 'It hums. The wood is warm. Behind you nobody moves at all'])))
    s.later(3.6, () => speak('Sir Zenith', ['We don’t know what is behind it.', 'We have never asked it, either.']))
  })

  // ---------- what one sees from it ----------
  const now = () => daysAt(serverNow())
  const globe = globeOf(body('earth'))
  const face = still(new T.MeshBasicMaterial({ map: globe.drawing(), fog: false }))
  const earth = new T.Group()
  const ball = new T.Mesh(new T.SphereGeometry(1, 64, 40), face)
  // drawn flat, as everything that far away is, with a line around it
  earth.add(ball, new T.Mesh(new T.RingGeometry(0.985, 1.045, 72), still(new T.MeshBasicMaterial({ color: INK, fog: false }))).translateZ(0.06))
  earth.scale.set(26, 26, 1.2)
  earth.position.set(-3, H + 47, HANG - 150)
  s.root.add(earth)
  let view = true
  const turn = () => {
    view = overTheWall(now())
    // noon in the middle, and north on top
    const m = new T.Matrix4().lookAt(new T.Vector3(...noonWay(now())), new T.Vector3(), new T.Vector3(0, 1, 0))
    ball.quaternion.setFromRotationMatrix(m).invert()
    // somebody may have painted it anew since
    if (face.map !== globe.drawing()) face.map = globe.drawing()
  }
  turn()
  s.act(-1, HANG + 3, 4.6, 'E: look out of the window', () => {
    if (!view) { const n = turnsIn(now()); return say(`Nothing. The sun has its back turned. It comes around again in ${n === 1 ? 'a day' : `${n} days`}. They look all the same`) }
    say(pick([`It is noon over ${noonOver(now())} right now, down there. Nobody at the window says a word`, `Small, wet, and all of it lit. Noon is over ${noonOver(now())}. Whoever is next to you moves over a little, so that you can see better`, 'Your own street is somewhere on it. From here one could put a thumb over it. Nobody up here ever has']))
  })

  // ---------- the log ----------
  const LOG = { x: 17.4, z: HANG + 6 }
  s.put(thing((q) => {
    q.prism(rect(-1.7, -1.3, 3.4, 2.6), 0, 0.4, WOOD); q.prism(rect(-0.4, -0.4, 0.8, 0.8), 0.4, 3.2, WOOD)
    q.prism(rect(-2.3, -1.6, 4.6, 3.2), 3.2, 3.6, OAK)
    // open at today
    for (const k of [-1, 1]) { q.prism(rect(k * 1.0 - 1, -1.35, 2, 2.7), 3.6, 3.72, RUST); q.prism(rect(k * 0.97 - 0.95, -1.25, 1.9, 2.5), 3.72, 3.98, CREAM); for (let i = 0; i < 8; i++) if (k < 0 || i < 5) q.prism(rect(k * 0.97 - 0.7, -1 + i * 0.27, k > 0 && i === 4 ? 0.6 : 1.4, 0.06), 3.98, 4.0, BLUE) }
    for (let i = 0; i < 6; i++) q.prism(rect(3 + (i % 2) * 0.12, -1 + (i % 3) * 0.1, 2.6, 2.1), i * 0.56, i * 0.56 + 0.52, BINDINGS[i])
  }), LOG.x, LOG.z, -0.12, 0, H)
  s.wall(LOG.x + 1.4, LOG.z, 7.4, 3.2, H + 4.2, 0, H - 2)
  s.act(LOG.x - 0.5, LOG.z + 3, 4.6, book.hint, book.do)
  // what one of them has drawn, from here
  s.put(thing((q) => {
    q.prism(rect(-3.2, -0.3, 6.4, 0.3), 0, 4.8, WOOD); q.prism(rect(-2.8, -0.42, 5.6, 0.14), 0.4, 4.4, CREAM)
    const [z, on] = [-0.44, (...p: [number, number][]) => q.line(...p.map(([x, y]): [number, number, number] => [x, y, -0.44]))]
    // a hill, a terrace, somebody at a tube with a sheet of paper at the end of it. The front is at -z, so left is right
    on([2.5, 1.2], [1.4, 1.7], [0.2, 1.4], [-1, 1.8], [-2.5, 1.3]); on([1.6, 1.62], [1.6, 2.3], [2, 2.3], [2, 1.5])
    on([0.6, 1.5], [0.6, 2.3], [0.45, 2.55], [0.6, 2.75], [0.75, 2.55], [0.6, 2.3]); on([0.6, 2.1], [0.2, 2.2])
    q.triangles([[0.3, 2.0, z], [0.2, 2.16, z], [-1.2, 3.0, z], [0.3, 2.0, z], [-1.2, 3.0, z], [-1.1, 2.84, z]], RUST); on([-0.4, 2.42], [-0.7, 1.6]); on([-0.4, 2.42], [-0.1, 1.5])
    for (let i = 0; i < 9; i++) on([-1.9 + Math.cos(i * 0.7) * 0.34, 3.7 + Math.sin(i * 0.7) * 0.34], [-1.9 + Math.cos(i * 0.7) * 0.55, 3.7 + Math.sin(i * 0.7) * 0.55])
  }), 15.6, IN - 0.1, 0, 0, H + 5.4)
  s.act(15.6, IN - 4, 4.4, 'E: look at the drawing', () => speak('The drawing', ['A terrace near Florence, very small, and somebody at a tube with a sheet of paper. In the corner is a date of theirs: June 1612.', 'Next to it, in Dame Audley’s hand: “He draws us every day at noon. He has the town quite right. He has left out the arms.”', 'And further down, in another ink: “We should not have waved.”']))

  // ---------- who stands there ----------
  const someone = (name: string, wear: string, x: number, lines: string[]) => { const f = s.someone(name, 'knight', '#c3b8a8', wear, x, HANG + 3.1, 0, lines); f.alien.root.position.y = s.high(x, HANG + 3.1) + H; return f }
  const watch = [
    someone('Sir Zenith', '#b8401f', -10.6, free ? ['Three knocks, from the inside. We did not know which side to stand on', 'The first one looked along the line and said: You are relieved. Nobody moved. We had never practiced that part'] : ['Mine has a red boat, and goes out every morning. In eleven years there was never a fish in it', 'We have our backs to the gate. If you were to ask us, we would say that we are listening to it']),
    someone('Dame Aurora', '#6b3a5c', -6.9, ['One is not supposed to have favorites. The third roof from the river. They hang out the washing, and it rains. Every time', 'They look up here with one hand over their eyes. It looks like a salute. We return it']),
    someone('Sir Candle', '#c98a2c', 3.9, free ? ['They wiped their feet. All of them. On the war mat', 'I have had soup. I did not know what to do with my hands'] : ['I started on Tuesday. That was before the ice', 'Two weeks out of four there is nothing to see. Those are the long ones']),
  ]
  const audley = someone('Dame Audley', '#2f6f7a', 9.6, ['“Small wet world. Still lit.” I have written that a hundred million times, and I have meant it each time', 'We have favorites. One is not supposed to. There was a hearth by a river that I looked at first every morning, for thirty years. Then it was dark. I wrote “dark”', 'Half of every month we look the other way, as the sun turns. Then I write: “Not in view. Presumably still lit”', 'Our orders are to hold the gate. There is nothing in them about saying good day. We have looked'])
  let [looks, inside, cheers, hum, since] = [0, false, 0, 0, 99]
  s.turns.push((dt) => {
    const { y } = eyes()
    const here = Math.abs(s.me.x) < W && s.me.z < IN && s.me.z > HANG - 1 && (y === undefined || y > H)
    // the first thing that they do is to look at you, and then very quickly at something else
    if (here && !inside) looks = 1.5
    inside = here
    earth.visible = here && view
    looks = Math.max(0, looks - dt)
    cheers = Math.max(0, cheers - dt)
    if ((since += dt) > 20) { since = 0; turn() }
    for (const f of [...watch, audley]) {
      const o = f.alien.root
      if (o.position.y < H - 1) continue
      const how: Pose | null = cheers ? 'cheer' : looks || f.talk ? null : 'wall'
      pose(f.alien, how)
      if (f.talk) continue
      const to = looks || cheers ? Math.atan2(f.x - s.me.x, f.z - s.me.z) : 0
      o.rotation.y += Math.atan2(Math.sin(to - o.rotation.y), Math.cos(to - o.rotation.y)) * (1 - Math.exp(-(looks ? 9 : 14) * dt))
    }
    // it is the loudest of them all, and it is never quite the same
    if (here && (hum -= dt) < 0) { hum = 2.3; sound.sing(pick([41, 41, 43.6]), 3, 0.5 + 0.9 * Math.max(0, 1 - Math.hypot(s.me.x, s.me.z - IN) / 26)) }
  })
  return { audley, up: H, spot: [audley.x, audley.z] as const, cheer: (seconds: number) => void (cheers = seconds), inView: () => view }
}
