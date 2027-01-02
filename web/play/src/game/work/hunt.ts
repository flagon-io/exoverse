/**
 * What the hunt (rules/story/hunt.ts) needs on top of what every stop has: the rooms inside of its four places and of head office, doors that open when one has got
 * that far, a lift, torches, flags, and the small things that lie on tables there.
 */
import * as T from 'three'
import { inside, rect } from '@/rules/home/house'
import type { Mark } from '@/rules/earth/landmarks'
import type { Point } from '@/rules/home/plan'
import { ARCHIVES, CAGE, CASTLE, DEEP, GATE, HALL, LIBRARY, LIFT, RECORDS, TORCHES, UP } from '@/rules/places/sites'
import type { Kind, Prop } from '@/rules/story/stops'
import { addGround, type Bare, dropLot, moveLot } from '@/rules/play/walk'
import { daylight } from '@/scene/light/daylight'
import { archivesIn } from '@/scene/earth/famous/archives-in'
import { castleIn } from '@/scene/earth/famous/castle-in'
import { libraryIn } from '@/scene/earth/famous/library-in'
import { caveSet } from '@/scene/earth/famous/cave-in'
import { pharosSet } from '@/scene/earth/famous/pharos-in'
import { assemblySet } from '@/game/places/assembly/set'
import { eiffelSet } from '@/game/places/eiffel'
import { launchSet } from '@/game/places/launch/set'
import type { Roar } from '@/game/places/launch/sound'
import { recordsIn } from '@/scene/earth/famous/records-in'
import type { Stage } from '@/scene/earth/famous/set'
import { still } from '@/scene/earth/land'
import type { Corner, Solid } from '@/engine/paint/solid'
import { scrap, thing } from '@/scene/space/surface'
import { board, lit } from '@/game/places/towns'
import { buttons, come, LANDS, OPENS, passed, SETS_OFF, sways, SWAPS, windows } from './cabin'

const paint = (c: string) => new T.Color(c)
const { cos, sin, PI, min, max } = Math
export type Drawn = { root: T.Group; mid: number; show?: (n: number) => void }
const box = (s: Solid, x: number, y: number, z: number, w: number, h: number, d: number, c: string) => s.add(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), paint(c), 30)
const tube = (s: Solid, x: number, y: number, z: number, r: number, h: number, c: string, n = 14, top = r) => s.add(new T.CylinderGeometry(top, r, h, n).translate(x, y + h / 2, z), paint(c), 40)
const ball = (s: Solid, x: number, y: number, z: number, r: number, c: string) => s.add(new T.SphereGeometry(r, 12, 8).translate(x, y, z), paint(c), 80)
const put = <O extends T.Object3D>(o: O, x: number, y: number, z: number, turn = 0) => (o.position.set(x, y, z), (o.rotation.y = turn), o)

// ---------- the small things ----------
const ITEMS: Record<string, (s: Solid) => void> = {
  wax: (s) => { for (const [x, r] of [[-0.3, 0.2], [0, -0.3], [0.3, 0.5]]) s.add(new T.BoxGeometry(0.24, 0.22, 1.5).rotateY(r).translate(x, 0.12, 0), paint('#b3262e'), 30); tube(s, 0.9, 0, 0.1, 0.3, 0.12, '#d9a441'); tube(s, 0.9, 0.12, 0.1, 0.1, 0.5, '#fff6e2', 8); ball(s, 0.9, 0.78, 0.1, 0.12, '#ffb04d') },
  pen: (s) => { tube(s, 0, 0, 0, 0.5, 0.3, '#33363f', 14); s.add(new T.CylinderGeometry(0.05, 0.12, 1.7, 8).rotateZ(0.5).translate(0.4, 0.95, 0), paint('#2f4377'), 40); s.add(new T.ConeGeometry(0.3, 0.9, 5).scale(1, 1, 0.3).rotateZ(-0.7).translate(0.95, 1.8, 0), paint('#f4ecdc'), 40) },
  glass: (s) => { tube(s, 0, 0, 0, 0.36, 0.06, '#dcecf0'); tube(s, 0, 0.06, 0, 0.05, 0.6, '#dcecf0', 6); tube(s, 0, 0.66, 0, 0.1, 0.8, '#f3d77a', 12, 0.38); s.add(new T.ConeGeometry(0.4, 0.24, 8).translate(0.3, 1.8, 0), paint('#e8608a'), 40); s.add(new T.CylinderGeometry(0.02, 0.02, 0.9, 4).rotateZ(-0.2).translate(0.2, 1.4, 0), paint('#8a5a3a'), 40) },
  pickles: (s) => { tube(s, 0, 0, 0, 0.6, 1.3, '#a9c98a', 16); for (let i = 0; i < 5; i++) s.add(new T.CapsuleGeometry(0.13, 0.7, 3, 6).rotateX((i - 2) * 0.06).translate(cos(i * 1.26) * 0.45, 0.62, sin(i * 1.26) * 0.45), paint('#5f8a3f'), 80); tube(s, 0, 1.3, 0, 0.62, 0.24, '#c9542f', 16); box(s, 0, 0.4, 0.6, 0.8, 0.5, 0.06, '#fff6e2') },
  sugar: (s) => { s.add(new T.BoxGeometry(1.1, 1.5, 0.7).translate(0, 0.75, 0), paint('#f7f2e6'), 30); box(s, 0, 1.5, 0, 1.12, 0.16, 0.3, '#e2d9c4'); box(s, 0, 0.4, 0.36, 0.8, 0.5, 0.04, '#3f7fd0') },
  cream: (s) => { tube(s, 0, 0, 0, 0.5, 0.6, '#c4ccd2', 18, 0.9); for (const [x, y, z, r] of [[0, 0.7, 0, 0.7], [0.3, 0.95, 0.1, 0.4], [-0.25, 1, 0.1, 0.36], [0, 1.25, 0, 0.26]]) ball(s, x, y, z, r, '#fffaf0') },
  lemons: (s) => { box(s, 0, 0, 0, 1.8, 0.12, 1.2, '#b98a5c'); for (const [x, z] of [[-0.4, 0.1], [0.4, -0.1]]) { s.add(new T.SphereGeometry(0.34, 12, 8, 0, PI * 2, 0, PI / 2).rotateX(PI).translate(x, 0.46, z), paint('#e8c22f'), 80); tube(s, x, 0.44, z, 0.33, 0.04, '#fff3a8', 14) } },
}
/** A clock with hands on a round face that can be read from across a yard. */
function face(r: number) {
  const g = thing((s) => {
    s.add(new T.CylinderGeometry(r, r, 0.3, 28).rotateX(PI / 2), paint('#33454f'), 40); s.add(new T.CylinderGeometry(r * 0.88, r * 0.88, 0.1, 28).rotateX(PI / 2).translate(0, 0, 0.14), paint('#fff6e2'), 40)
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; s.add(new T.BoxGeometry(r * 0.06, r * (i % 3 ? 0.1 : 0.2), 0.04).translate(0, r * 0.74, 0.21).rotateZ(a), paint('#22262b'), 30) }
  })
  const [h, m] = [[0.5, 0.1], [0.72, 0.06]].map(([l, w]) => { const n = lit((s) => box(s, 0, -r * 0.1, 0.24, r * w, r * l, 0.05, '#22262b')); g.add(n); return n })
  return { g, set: (hour: number) => { h.rotation.z = -((hour % 12) / 12) * PI * 2; m.rotation.z = -(hour % 1) * PI * 2 } }
}
/** The slip, flat, from its middle: three straight sides and one that somebody tore. */
const TORN = () => new T.Shape([[-0.85, -1], [0.55, -1], [0.78, -0.72], [0.6, -0.45], [0.86, -0.2], [0.7, 0.12], [0.94, 0.38], [0.66, 0.66], [0.8, 1], [-0.85, 1]].map(([x, y]) => new T.Vector2(x, y)))
type Mine = 'spot' | 'plaque' | 'item' | 'keypad' | 'button' | 'shaft' | 'slip' | 'warmer' | 'clock' | 'glasses' | 'reader'
export const HUNTED: Record<Mine, (p: Prop) => Drawn> = {
  spot: () => ({ root: new T.Group(), mid: 4 }),
  plaque: () => ({ mid: 3.6, root: thing((s) => { tube(s, 0, 0, 0, 0.8, 0.2, '#8a6a3c'); tube(s, 0, 0.2, 0, 0.14, 3, '#c9a24e', 8); s.add(new T.BoxGeometry(3, 0.14, 2).rotateX(0.7).translate(0, 3.5, 0), paint('#8a6a3c'), 30); for (let i = 0; i < 6; i++) s.add(new T.BoxGeometry(i ? 2.3 - (i % 3) * 0.3 : 1.4, 0.03, i ? 0.1 : 0.18).translate(0, 0.09, -0.75 + i * 0.27).rotateX(0.7).translate(0, 3.5, 0), paint('#f3d79a'), 30) }) }),
  item: (p) => ({ mid: 0.8, root: thing(ITEMS[p.word!]) }),
  keypad: () => {
    const lamp = lit((s) => ball(s, 0, 5.9, 0.3, 0.16, '#ff5a4a'))
    const ok = lit((s) => ball(s, 0, 5.9, 0.3, 0.17, '#5fe08a'))
    ok.visible = false
    return { mid: 4.8, show: (n) => { ok.visible = n > 0; lamp.visible = !ok.visible }, root: thing((s) => { box(s, 0, 3.6, 0, 1.6, 2.6, 0.4, '#4c565c'); box(s, 0, 5.2, 0.2, 1.1, 0.4, 0.06, '#8fe0c0'); for (let i = 0; i < 12; i++) box(s, -0.4 + (i % 3) * 0.4, 4.8 - Math.floor(i / 3) * 0.32, 0.22, 0.28, 0.22, 0.08, '#e8ecea'); tube(s, 0, 3.66, 0.2, 0.2, 0.05, '#b3262e') }).add(lamp, ok) }
  },
  button: (p) => ({ mid: 4, root: thing((s) => { tube(s, 0, 0, 0, 0.7, 0.2, '#4c565c'); tube(s, 0, 0.2, 0, 0.2, 3, '#c4ccd2', 8); s.add(new T.BoxGeometry(1.6, 1, 1).rotateX(0.5).translate(0, 3.5, 0), paint('#4c565c'), 30); s.add(new T.CylinderGeometry(0.4, 0.4, 0.3, 18).translate(0, 0.6, 0.1).rotateX(0.5).translate(0, 3.5, 0), paint('#d23b2a'), 40) }).add(put(board(p.word!, 0.4, '#fff6e2', '#2f5f58'), 0, 4.9, 0)) }),
  shaft: () => {
    const lift = thing((s) => {
      box(s, 0, 0, 0, 9, 0.5, 5.4, '#8f9aa0'); box(s, 0, 0.5, 0, 7.4, 2, 3.6, '#5a6b58'); box(s, 0, 2.5, 0, 7.8, 0.24, 4, '#d9a441')
      s.add(new T.BoxGeometry(3.6, 0.1, 2.6).rotateX(0.3).translate(0, 3.1, 0), paint('#efdcb4'), 30); for (let i = 0; i < 7; i++) s.add(new T.BoxGeometry(2.7 - (i % 3) * 0.3, 0.03, 0.07).translate(0, 0.08, -0.9 + i * 0.24).rotateX(0.3).translate(0, 3.1, 0), paint('#8a6248'), 30)
      // what sticks out behind it, by a corner
      s.add(new T.ExtrudeGeometry(TORN(), { depth: 0.03, bevelEnabled: false }).rotateZ(0.14).rotateX(-PI / 2).translate(1.25, 0.06, -0.8).rotateX(0.3).translate(0, 2.98, 0), paint('#d9bd84'), 30)
      for (const e of [-1, 1]) box(s, e * 5.3, 0, -3.4 + 0, 1, 0.7, 1, '#e8b83c'); tube(s, 0, 0.5, 0, 0.3, 0.01, '#33363f')
    })
    const glass = new T.Mesh(new T.BoxGeometry(7.2, 1.5, 3.6).translate(0, 3.4, 0), new T.MeshBasicMaterial({ color: '#bfe6df', transparent: true, opacity: 0.22, depthWrite: false }))
    lift.add(glass)
    return { root: new T.Group().add(lift), mid: 3, show: (n) => { lift.position.y = 0.1 + (1 - n) * 16; lift.visible = n > 0.01 } }
  },
  slip: () => {
    const words = lit((s) => { for (let i = 0; i < 6; i++) box(s, -0.12 + 0.05 * (i % 2), 0.13, -0.72 + i * 0.27, 1.16 - (i % 3) * 0.16, 0.015, 0.06, '#8a5a2c') })
    return { mid: 0.4, show: (n) => void (words.visible = n > 0), root: thing((s) => {
      // a towel, folded once, and on it a slip the size of a hand, torn down one side
      box(s, 0, 0, 0, 3.4, 0.06, 2.8, '#fffaf0'); for (const z of [-1.1, 1.1]) box(s, 0, 0.06, z, 3.4, 0.01, 0.14, '#7fa3ac')
      s.add(new T.ExtrudeGeometry(TORN(), { depth: 0.04, bevelEnabled: false }).rotateX(-PI / 2).translate(0, 0.07, 0), paint('#ecd7ab'), 30)
    }).add(words) }
  },
  warmer: () => ({ mid: 1.6, root: thing((s) => { tube(s, 1, 0, 0, 0.5, 0.14, '#33363f'); s.add(new T.CylinderGeometry(0.07, 0.07, 3, 6).translate(1, 1.5, 0), paint('#c4ccd2'), 40); s.add(new T.CylinderGeometry(0.06, 0.06, 1, 6).rotateZ(PI / 2).translate(0.5, 3, 0), paint('#c4ccd2'), 40); s.add(new T.ConeGeometry(0.75, 0.8, 16, 1, true).translate(0, 2.6, 0), paint('#c9542f'), 40) }).add(lit((s) => { s.add(new T.CylinderGeometry(0.62, 0.62, 0.06, 16).translate(0, 2.24, 0), paint('#ffb04d'), 40) })) }),
  clock: (p) => {
    const f = face(1.9)
    const back = face(1.9)
    return { mid: 6, show: (h) => { f.set(h); back.set(h) }, root: thing((s) => { tube(s, 0, 0, 0, 1.3, 0.6, '#2d5f9f', 12); tube(s, 0, 0.6, 0, 0.9, 1.2, '#3f7fd0', 12, 0.5); tube(s, 0, 1.8, 0, 0.42, 6.6, '#3f7fd0', 10); tube(s, 0, 8.3, 0, 0.8, 0.4, '#d9a441', 12); box(s, 0, 8.6, 0, 4.2, 4.2, 0.9, '#2d5f9f'); s.add(new T.ConeGeometry(1.1, 1.4, 4).rotateY(PI / 4).translate(0, 13.5, 0), paint('#d9a441'), 30); s.add(new T.CylinderGeometry(0.1, 0.1, 1.6, 6).rotateX(PI / 2).translate(0, 5, 1), paint('#d9a441'), 40); s.add(new T.TorusGeometry(0.7, 0.13, 6, 18).translate(0, 5, 1.8), paint('#d9a441'), 50) }).add(put(f.g, 0, 10.7, 0.5), put(back.g, 0, 10.7, -0.5, PI), put(board(p.word!, 0.5, '#fff6e2', '#2d5f9f'), 0, 7.2, 0.5)) }
  },
  glasses: () => ({ mid: 0.8, root: thing((s) => { box(s, 0, 0, 0, 2.6, 0.5, 1.4, '#9a7038'); s.add(new T.BoxGeometry(2.6, 0.14, 1.4).rotateX(-1.1).translate(0, 1, -0.95), paint('#b98a4a'), 30); for (const [x, c] of [[-0.72, '#d9503c'], [0, '#4fae6a'], [0.72, '#3f7fd0']] as const) { s.add(new T.TorusGeometry(0.33, 0.06, 6, 18).rotateX(-1).translate(x, 0.75, 0.1), paint('#d9a441'), 50); s.add(new T.CylinderGeometry(0.31, 0.31, 0.04, 16).rotateX(PI / 2 - 1).translate(x, 0.75, 0.1), paint(c), 40) } }) }),
  reader: (p) => { const c = { red: '#d9503c', green: '#4fae6a', blue: '#3f7fd0' }[p.word!]!; return { mid: 1, root: thing((s) => { box(s, 0, 0, 0.7, 2.2, 0.05, 1.6, '#4a332a'); tube(s, 1.4, 0, 0.7, 0.24, 0.1, '#c9a24e'); s.add(new T.CylinderGeometry(0.05, 0.05, 1.4, 6).translate(1.4, 0.75, 0.7), paint('#c9a24e'), 40); s.add(new T.TorusGeometry(0.55, 0.08, 6, 20).rotateX(PI / 2 - 0.5).translate(0.7, 1.4, 0.7), paint('#c9a24e'), 50) }).add(lit((s) => s.add(new T.CylinderGeometry(0.5, 0.5, 0.04, 18).rotateX(-0.5).translate(0.7, 1.4, 0.7), paint(c), 40))) } },
}
export const isMine = (k: Kind): k is Mine => k in HUNTED

// ---------- light for whoever is inside ----------
const INDOORS = { indoorsWarm: { value: 0.3 } }
/** For a place that has a light of its own: how much of it there is. */
export const warmth = (k: number) => void (INDOORS.indoorsWarm.value = k)
/** People and things in a room get their light from the room, whatever the sun does. */
export function lamplit(root: T.Object3D) {
  root.traverse((o) => {
    const m = (o as T.Mesh).material as T.Material | undefined
    if (!(m instanceof T.MeshLambertMaterial) || m.userData.inside) return
    m.userData.inside = true
    const [was, key] = [m.onBeforeCompile, m.customProgramCacheKey()]
    m.onBeforeCompile = function (this: T.Material, shader, renderer) {
      was.call(this, shader, renderer)
      Object.assign(shader.uniforms, INDOORS)
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform float indoorsWarm;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.9, 0.76) * indoorsWarm;')
    }
    m.customProgramCacheKey = () => `inside ${key}`
  })
}

// ---------- the rooms ----------
type Place = { x: number; z: number; y: number }
export type Here = {
  me: Place & { yaw?: number }
  /** Where the landmark stands in the scene. */
  spot: { x: number; z: number; turn: number }
  ground: number
  /** How high the land is that lifts people by itself there, in the frame of the place. */
  land?: (x: number, z: number) => number
  /** Whether a step of the quest has been done. */
  past: (on: string) => boolean
  /** Lifts whoever rides by so much. */
  ride: (dy: number, /** Or along, in the scene. */ along?: Point) => void
}
type Sounds = { door: () => void; hum: () => void; bell: () => void; fire: () => void; /** Somebody's shoe on iron. */ step?: () => void; rock: () => void; /** Something heavy sets off, or lands. */ thump?: (force: number) => void; /** One drop of water, somewhere in the back. */ drip?: () => void; /** One note: how high, how long and how loud. */ sing?: (hz: number, seconds: number, loud: number) => void }
type Door = { id: string; at: Bare; root: T.Group; open: (h: Here) => boolean; up: number; k: number; shut: boolean | null; rock?: boolean }
export type Seat = { x: number; y: number; z: number; /** Radians, as of a player. */ yaw: number; up: Point }
export type Set = {
  root: T.Group
  /** Things of the place itself that can be used, whatever the story says. */
  own: { id: string; name: string; hint: string; x: number; z: number; y: number }[]
  use: (id: string) => boolean
  within: (x: number, z: number, y: number) => boolean
  tick: (h: Here, seconds: number, sounds: Sounds) => void
  /** On the way to another floor: where one has to go first. */
  via: (from: number, to: number) => Point | null
  /** Where one has to go first, for a place that knows better: nowhere at all while something takes one there. */
  lead?: (me: Place, goals: [x: number, z: number, y?: number][]) => [x: number, z: number, y?: number][] | null
  /** Whether something of the stop can be seen at all just now. */
  shows?: (id: string) => boolean
  /** Whether no marker may stand there now: one looks for oneself. */
  quiet?: () => boolean
  /** What a ride does to the eyes of whoever is on it. */
  sways?: () => { y: number; roll: number; pitch: number; knock: number } | null
  /** Where one sits in there, which way one looks, and where one stands once one gets up. */
  seat?: () => Seat | null
  rise?: () => void
  /** What there is to say where nothing is in front of one. */
  says?: () => { say: string; hint: string } | null
  /** Water to swim in there: how high its surface is, whether whoever swims is out of breath, and where the air is if it isn't right above them. */
  wet?: (x: number, z: number, y: number) => { top: number; out: boolean; air: Point | null } | null
  /** How loud a rocket is from where one stands. */
  roar?: () => Roar | null
  dispose: () => void
}
const flat = (w: number, h: number, d: number, c: string, trim: string, steel = false) => thing((s) => {
  box(s, 0, 0, 0, w, h, d, c)
  if (steel) { box(s, 0, h * 0.45, 0, w - 0.6, 0.3, d + 0.16, trim); box(s, 0, 0, 0, 0.08, h, d + 0.1, '#33363f') } else for (const [y, k] of [[0.08, 0.34], [0.52, 0.4]]) box(s, 0, h * y, 0, w - 1.2, h * k, d + 0.14, trim)
})
/** What is asked on the floor of head office goes around in the tubes, from one department to the next, and around again. And the glass in the gate breathes. */
function questions(root: T.Group, ticks: Set['tick'][]) {
  const [x0, x1, z0, z1, y] = [-60, -3, -26.5, 8.4, DEEP + 10.7]
  const [long, deep] = [x1 - x0, z1 - z0]
  const all = ['#c9542f', '#3f8f6a', '#3f7fd0'].map((c) => { const o = thing((s) => { s.add(new T.CapsuleGeometry(0.5, 1.5, 4, 10).rotateZ(PI / 2), paint('#e8b83c'), 50); s.add(new T.CylinderGeometry(0.54, 0.54, 0.5, 12).rotateZ(PI / 2), paint(c), 40) }); lamplit(o); root.add(o); return o })
  const around = (d: number): [number, number, number] => { d %= 2 * (long + deep); return d < long ? [x0 + d, z0, 0] : d < long + deep ? [x1, z0 + d - long, PI / 2] : d < 2 * long + deep ? [x1 - (d - long - deep), z1, 0] : [x0, z1 - (d - 2 * long - deep), PI / 2] }
  const glow = new T.Mesh(new T.IcosahedronGeometry(1.9, 1), new T.MeshBasicMaterial({ color: '#7cc8ff', transparent: true, opacity: 0, depthWrite: false }))
  root.add(put(glow, GATE.x + 1.1, DEEP + GATE.r + 1.2 + sin(-0.28) * GATE.r, GATE.z + cos(-0.28) * GATE.r))
  let time = 0
  ticks.push((h, seconds, sounds) => {
    const below = h.me.y < DEEP + 10
    for (const o of all) o.visible = below
    if (!below) return
    const was = time
    time += seconds
    all.forEach((o, i) => { const [x, z, turn] = around(time * 17 + (i * 2 * (long + deep)) / 3.3); put(o, x, y, z, turn) })
    const breath = 0.5 - 0.5 * cos((time / BREATH) * PI * 2)
    glow.material.opacity = 0.06 + breath * 0.2
    glow.scale.setScalar(0.85 + breath * 0.25)
    if (Math.floor(time / BREATH) !== Math.floor(was / BREATH) && h.me.x < -60) sounds.sing?.(98, BREATH, 0.22)
  })
}
/** How many seconds the glass takes for it. */
const BREATH = 5
let made = 0
export function buildSet(mark: Mark): Set | null {
  if (mark === 'launchpad') return launchSet()
  if (mark === 'concern') return assemblySet()
  if (mark === 'eiffel') return eiffelSet()
  if (mark === 'maros') return caveSet()
  if (mark === 'pharos') return pharosSet()
  if (mark !== 'archives' && mark !== 'rushmore' && mark !== 'library' && mark !== 'castle') return null
  const root = new T.Group()
  const id = `hunt ${++made}`
  const doors: Door[] = []
  const solids: Bare[] = []
  const stages: { stage: Stage; group: T.Group }[] = []
  const add = (stage: Stage) => { const group = stage.built(); root.add(group); stages.push({ stage, group }); return group }
  const door = (name: string, x: number, z: number, w: number, d: number, y: number, high: number, look: T.Group, open: Door['open'], up = 1, rock = false) => {
    root.add(put(look, x, y, z))
    lamplit(look)
    doors.push({ id: `${id} ${name}`, at: { kind: 'wall', outline: rect(x - w / 2, z - d / 2, w, d), low: y, high: y + high }, root: look, open, up, k: 0, shut: null, rock })
  }
  let ride: { t: number; by: number } | null = null
  let felt: ReturnType<typeof sways> | null = null
  const panes: ReturnType<typeof windows>[] = []
  const own: Set['own'] = []
  const ticks: Set['tick'][] = []
  /** A lift of two cabins that look the same: the buttons in them, and what happens once one is pressed. */
  const lift = mark === 'castle' ? { ...CAGE, low: DEEP } : { ...LIFT, low: 0.5 }
  const lifts = () => {
    const pads = ([['up', lift.low + lift.up], ['down', lift.low]] as const).map(([n, y]) => {
      const mine = { id: `lift ${n}`, name: 'A button in the lift', hint: '', x: lift.x + 4, z: lift.z + 2, y }
      own.push(mine)
      const pad = buttons()
      lamplit(pad.root)
      root.add(put(pad.root, lift.x + 4.8, y, lift.z + 2))
      return { pad, mine, usual: n === 'up' ? 'E to go down' : 'E to go up' }
    })
    ticks.push((h, seconds, sounds) => {
      if (ride) {
        const was = ride.t
        const over = (at: number) => was < at && ride!.t >= at
        ride.t += seconds
        const aboard = Math.abs(h.me.x - lift.x) < 5.4 && Math.abs(h.me.z - lift.z) < 5.4
        if (over(SETS_OFF)) sounds.thump?.(4), aboard && sounds.sing?.(ride.by < 0 ? 52 : 58, LANDS - SETS_OFF, 0.35)
        if (passed(ride.t) !== passed(was)) sounds.hum()
        if (over(SWAPS) && aboard) h.ride(ride.by)
        if (over(LANDS)) sounds.thump?.(9)
        felt = aboard ? sways(ride.t, ride.by < 0) : null
        // the lamps go up past somebody who goes down
        for (const w of panes) w.show(come(ride.t) * (ride.by < 0 ? 1 : -1))
        if (ride.t > OPENS) sounds.bell(), (ride = null), panes.forEach((w) => w.show(0))
      } else felt = null
      for (const { pad, mine, usual } of pads) pad.show(ride?.t ?? null, !!ride && ride.by > 0), (mine.hint = ride ? 'it is on its way' : usual)
    })
  }
  /** A door of the lift, with windows in it. */
  const liftDoor = () => { const w = windows(); panes.push(w); const o = flat(8, 8.6, 0.5, '#b9c4c8', '#8f9aa0', true); o.add(w.root); return o }
  let rooms = [] as { outline: Point[]; y: number; high: number }[]
  if (mark === 'archives') {
    const o = archivesIn()
    add(o.stage)
    solids.push(...o.solids)
    rooms = ARCHIVES
    door('staff', 63, 20, 6, 0.6, UP, 8.4, flat(6, 8.4, 0.6, '#6b4632', '#7d5540'), (h) => h.past('case:talk'))
    door('lab', 0, 6, 8, 0.8, 0.5, 8.6, flat(8, 8.6, 0.8, '#8f9aa0', '#c9542f', true), (h) => h.past('case:code'))
    for (const [n, y] of [['above', UP], ['below', 0.5]] as const) door(`lift ${n}`, LIFT.x, 7.5, 8, 0.5, y, 8.6, liftDoor(), () => !ride)
    lifts()
  } else if (mark === 'castle') {
    const o = castleIn()
    add(o.stage)
    solids.push(...o.solids)
    rooms = CASTLE
    lifts()
    /** In a wall that looks to the left and to the right. */
    const across = (look: T.Group) => { look.rotation.y = PI / 2; return new T.Group().add(look) }
    for (const [n, y] of [['above', lift.low + lift.up], ['below', lift.low]] as const) door(`lift ${n}`, 60.6, lift.z, 0.5, 8, y, 8.6, across(liftDoor()), () => !ride)
    // a sheet hangs in front of it, with a sign that has kept everybody away since 1951
    const sheet = thing((s) => { for (let i = 0; i < 10; i++) box(s, -4.5 + i, 0.1, i % 2 ? 0.16 : -0.1, 1.04, 11, 0.4, i % 2 ? '#f1e9da' : '#ddd3c2'); box(s, 0, 11, 0, 10.6, 0.4, 0.7, '#8a6a4a') })
    sheet.add(put(board('WET PAINT', 1.1, '#fff6e2', '#b3322a'), 0, 5.6, 0.5))
    sheet.rotation.y = -PI / 2
    door('paint', 58.9, lift.z, 0.8, 10, 0.5, 11, new T.Group().add(sheet), (h) => h.past('office:paint'))
    questions(root, ticks)
    door('closet', 12, -3.5, 6, 0.6, DEEP, 7.6, flat(6, 7.6, 0.6, '#7d5540', '#8f6650'), (h) => h.past('office:past'))
    door('floor', -0.5, -9, 0.6, 8, DEEP, 8.4, across(flat(8, 8.4, 0.6, '#8f9aa0', '#3f7fd0', true)), (h) => h.past('office:sorry'))
    door('gate', -62.5, -9, 0.6, 8, DEEP, 8.4, across(flat(8, 8.4, 0.6, '#6b5d5a', '#d9a441', true)), (h) => h.past('office:ask'))
  } else if (mark === 'library') {
    const o = libraryIn()
    add(o.stage)
    solids.push(...o.solids)
    rooms = LIBRARY
  } else {
    const o = recordsIn()
    solids.push(...o.solids)
    rooms = RECORDS
    const groups = o.parts.map(add)
    // dark until somebody lights the first one
    const flames = TORCHES.map((two) => two.map(([x, y, z]) => { const g = lit((s) => { s.add(new T.ConeGeometry(0.62, 2, 7).translate(0, 1, 0), paint('#ff8a2f'), 40); s.add(new T.ConeGeometry(0.36, 1.3, 7).translate(0, 0.75, 0.32), paint('#ffd84a'), 40) }); root.add(put(g, x, y, z)); return g }))
    const dark = paint('#2c2a4a')
    const white = paint('#ffffff')
    let light = -1
    ticks.push((h, seconds, sounds) => {
      const on = h.past('hall:torch')
      // whoever comes back finds it lit
      if (light < 0) light = on ? 99 : 0
      const was = light
      if (on) light += seconds
      groups.forEach((g, i) => {
        const at = i === groups.length - 1 ? groups.length * 0.75 + 0.6 : i * 0.75
        if (on && was <= at && light > at) i === groups.length - 1 ? sounds.bell() : sounds.fire()
        const k = on ? min(1, max(0, (light - at) / 0.35)) : 0
        const m = (g.children[0] as T.Mesh).material as T.MeshBasicMaterial
        m.color.copy(dark).lerp(white, k * (i < flames.length ? 0.96 + 0.04 * sin(light * 11 + i * 2) : 1))
      })
      flames.forEach((two, i) => two.forEach((f, j) => { f.visible = on && light > i * 0.75; const t = light * 9 + i * 1.7 + j; f.scale.set(1 + sin(t * 1.3) * 0.08, 1 + sin(t) * 0.16, 1); f.rotation.z = sin(t * 0.7) * 0.08 }))
    })
    door('rock', HALL.x, HALL.z - 3, HALL.half * 2, 1.6, 0.4, HALL.high, thing((s) => { box(s, 0, 0, 0, HALL.half * 2, HALL.high, 1.6, '#a3968a'); for (let i = 0; i < 9; i++) box(s, -5.6 + i * 1.4, 1, 0.82, 0.12, HALL.high - 2, 0.05, '#7f7369') }), (h) => h.past('face:yes'), -1, true)
    // flags along the avenue, all of them in the same wind
    const n = 10
    const cloth = new T.PlaneGeometry(6.4, 3.8, n, 1).translate(3.2, 0, 0)
    const hem = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array((n * 2 + 3) * 3), 3))
    const ink = still(new T.LineBasicMaterial({ color: '#241f33' }))
    const start = Float32Array.from(cloth.getAttribute('position').array)
    const COLORS = ['#c9403a', '#2f5fa8', '#e8b83c', '#3f8f5c', '#f4ecdc', '#7a4a8f', '#d9772f']
    for (const e of [-1, 1]) for (let i = 0; i < 7; i++) {
      const g = put(new T.Group(), e * 24, 0, 502 + i * 25, e > 0 ? 0.35 : 0.2)
      const pole = thing((s) => { tube(s, 0, 23, 0, 0.16, 11, '#d9d2c4', 7); ball(s, 0, 34.2, 0, 0.36, '#d9a441') })
      const f = new T.Mesh(cloth, still(new T.MeshBasicMaterial({ color: COLORS[(i * 3 + (e > 0 ? 2 : 0)) % 7], side: T.DoubleSide })))
      const stripe = new T.Mesh(cloth, still(new T.MeshBasicMaterial({ color: COLORS[(i * 3 + 4 + (e > 0 ? 2 : 0)) % 7], side: T.DoubleSide })))
      stripe.scale.set(1, 0.34, 1)
      stripe.position.z = 0.03
      const back = stripe.clone()
      back.position.z = -0.03
      const line = new T.Line(hem, ink)
      for (const o of [f, stripe, back, line]) { const holder = put(new T.Group().add(o), 0.2, 31.6, 0); g.add(holder); o.frustumCulled = false }
      root.add(g.add(pole))
    }
    let wind = 0
    ticks.push((h, seconds) => {
      if (h.me.z < 200) return
      wind += seconds
      const p = cloth.getAttribute('position') as T.BufferAttribute
      const at = (i: number, j: number): Corner => { const k = (j * (n + 1) + i) * 3; const x = start[k]; return [x * 0.96, start[k + 1] - x * x * 0.018, sin(x * 1.25 - wind * 4.2) * x * 0.13] }
      for (let j = 0; j < 2; j++) for (let i = 0; i <= n; i++) p.setXYZ(j * (n + 1) + i, ...at(i, j))
      p.needsUpdate = true
      const q = hem.getAttribute('position') as T.BufferAttribute
      for (let i = 0; i <= n; i++) { q.setXYZ(i, ...at(i, 0)); q.setXYZ(n * 2 + 1 - i, ...at(i, 1)) }
      q.setXYZ(n * 2 + 2, ...at(0, 0))
      q.needsUpdate = true
    })
  }
  let laid = false
  let last = ''
  return {
    root, own,
    sways: () => felt,
    use(what) {
      if (!own.some((o) => o.id === what)) return false
      ride ??= { t: 0, by: what === 'lift up' ? -lift.up : lift.up }
      return true
    },
    within: (x, z, y) => rooms.some((r) => y > r.y - 1.5 && y < r.y + r.high && inside(r.outline, x, z)),
    via: (from, to) => ((mark === 'archives' || mark === 'castle') && Math.abs(from - to) > 9 ? [lift.x, lift.z] : null),
    tick(h, seconds, sounds) {
      INDOORS.indoorsWarm.value = 0.22 + 0.46 * daylight().dark
      root.position.y = h.ground
      if (!laid) laid = true, addGround(id, solids, h.spot)
      const spot = `${h.spot.x} ${h.spot.z} ${h.spot.turn}`
      if (spot !== last) { last = spot; moveLot(id, h.spot); for (const d of doors) moveLot(d.id, h.spot) }
      for (const d of doors) {
        const open = d.open(h)
        if (d.shut === null) d.k = open ? 1 : 0
        if (d.shut !== !open) {
          if (d.shut !== null) d.rock ? sounds.rock() : sounds.door()
          d.shut = !open
          if (open) dropLot(d.id)
          else addGround(d.id, [d.at], h.spot)
        }
        d.k += Math.sign(+open - d.k) * min(Math.abs(+open - d.k), seconds * (d.rock ? 0.35 : 2.2))
        d.root.position.y = d.at.low + d.up * d.k * (d.at.high - d.at.low + 0.1)
        d.root.visible = d.k < 0.999
      }
      for (const t of ticks) t(h, seconds, sounds)
    },
    dispose() {
      dropLot(id)
      for (const d of doors) dropLot(d.id)
      scrap(root)
    },
  }
}
