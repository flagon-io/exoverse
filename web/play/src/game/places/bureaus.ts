/**
 * The Visitors' Bureaus: one building, wherever the server puts one. It passes for tourist information, as long as nobody looks at the
 * clerk for too long. Its frame is x to the right and z to the front, with the street at the front.
 */
import * as T from 'three'
import type { Post } from '@/rules/base/answers'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { DEEP, WIDE } from '@/rules/earth/places'
import { PLAIN } from '@/rules/people/looks'
import { knows, LOST, open, past, stepOf, wants } from '@/rules/story/story'
import { waitsFor } from '@/rules/people/voices'
import { addGround, type Bare, dropLot, moveLot } from '@/rules/play/walk'
import { buildAlien } from '@/scene/people/aliens'
import { hem, loft, stroke } from '@/engine/paint/clay'
import { hud, note, setHud } from '@/state/game'
import { footShadow, lift, litRoom, snowy, stands, still } from '@/scene/earth/land'
import { Kit } from '@/scene/earth/landmarks'
import { write } from '@/engine/paint/letters'
import { call } from '@/state/live'
import type { Neighborhood, Pad } from '@/scene/earth/neighborhood'
import { buildPerson } from '@/scene/people/person'
import { arrow, bulbs, neonText, type Place, slab, tube } from '@/scene/earth/signs'
import { type Corner, meshOf, neon, pen, roomPaint } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { ask, closed, did, hearFrom, speak, story } from '@/state/story'
import { scrap, thing } from '@/scene/space/surface'
import { buildSheet, type Sheet } from '@/scene/things/door'
import { board } from './towns'
import { capitolSite } from '@/rules/places/capitol'
import type { Bound } from '@/game/voyage'

const CLERK = 'The clerk'
/** How long something stays loaded, in feet. */
const LAID = 3000
type V = [number, number, number]
type Eyes = { x: number; y: number; z: number; yaw: number; pitch: number; afoot: boolean }
type Aim = { id: 'clerk' | 'staff' | 'frame'; up: Up }
type Up = Post & { group: T.Group; made: T.BufferGeometry[]; live: T.Group; clerk: Clerk; staff: T.Object3D; sheet: Sheet; /** Whether they have been away from the frame since they last went through. */ ready: boolean; dot: T.Object3D; blocks: Bare[]; open: boolean; spot: Point; talk: number; asked: number }
export type Bureaus = {
  /** The name of the one that somebody stands at. */
  near: (x: number, z: number) => string | null
  /** Asks for what is around, if fetch, and puts all of it where it belongs. */
  tick: (eyes: Eyes, seconds: number, fetch: boolean) => void
  hint: () => { say: string; hint: string } | null
  key: (code: string) => boolean
  /** Where one is wanted, if one is. */
  where: () => Point[]
  /** All that are known around here, for the map. */
  all: () => Point[]
  shift: (by: Point) => void
  dispose: () => void
}
/** The one whose blue door is being looked at. */
let standing: Post | null = null
export const bureauHere = () => standing
/** The same for a gate that stands somewhere else, as under a capitol. */
export const standAt = (p: Post | null) => void (standing = p)
let goes: ((to: Bound, name: string) => void) | null = null
/** Through the closet to the Lost and Found, for whoever picks it on the board next to the door. */
export const toShelves = () => goes?.(LOST, 'The Lost and Found')
/** And under a capitol, by its region. */
export const toCapitol = (region: string, name: string, front = false) => { entered = front; goes?.(capitolSite(region), name) }
let entered = false
/** Whether whoever comes to a capitol right now comes in by its front door. Only the first who asks is told. */
export const byFront = () => { const yes = entered; entered = false; return yes }

const paint = (c: string) => new T.Color(c)
/** Where things are in it. The back room begins behind the partition. */
const [HALF, FRONT, BACK, PART] = [20, 12, -13, -5]
const DOOR = { from: 9, to: 13 }
const FRAME = { x: -8, z: -11.4 }
/** The roof is folded the wrong way up, which was modern once. */
const roofAt = (z: number) => (z > -2 ? 11.4 + ((z + 2) / 18) * 3.8 : 11.4 + ((-2 - z) / 14) * 2)

/** As long as nobody on earth expects anyone from elsewhere, all of this passes for a town office that tries a little hard. Once somebody has seen the Layover there is no point in pretending. */
const hiding = () => !knows(story())
function draw(shy: boolean) {
  const k = new Kit()
  const [cream, trim, teal, roof, floor, wood, pale, ink, steel] = ['#f1e6cd', '#d9c9a4', '#2f9c95', '#e2603a', '#cbbd9d', '#b07a48', '#fff6e2', '#3a4152', '#aeb6bd'].map(paint)
  // the step and the floor, a little above the grass
  k.box(0, 0, WIDE - 1, DEEP, 0, 0.3, trim, true)
  k.box(0, -0.5, HALF * 2, FRONT - BACK, 0.3, 0.5, roomPaint(floor), true)
  for (let x = -16; x <= 16; x += 4) k.s.line([x, 0.51, FRONT - 0.6], [x, 0.51, PART + 0.4])
  for (let z = -4; z < FRONT; z += 4) k.s.line([-HALF + 0.6, 0.51, z], [HALF - 0.6, 0.51, z])
  // walls up to the roof, whatever height that has there
  const side = (x: number, z0: number, z1: number, color: T.Color) => {
    for (const s of [-1, 1]) {
      const u = x + s * 0.3
      k.quad([u, 0.5, z0], [u, 0.5, z1], [u, roofAt(z1), z1], [u, roofAt(z0), z0], s === Math.sign(x) ? color : roomPaint(color))
    }
    k.solid([[x - 0.3, z0], [x + 0.3, z0], [x + 0.3, z1], [x - 0.3, z1]], 0, 11)
  }
  for (const s of [-1, 1]) {
    for (const [a, b] of [[BACK, -2], [-2, FRONT]]) side(s * (HALF - 0.3), a, b, cream)
    k.s.line([s * HALF, 0.5, BACK], [s * HALF, roofAt(BACK), BACK], [s * HALF, roofAt(-2), -2], [s * HALF, roofAt(FRONT), FRONT], [s * HALF, 0.5, FRONT])
    k.box(s * (HALF + 0.03), (FRONT + BACK) / 2, 0.1, FRONT - BACK - 0.2, 2.6, 3.3, teal)
  }
  k.box(0, BACK + 0.3, HALF * 2, 0.6, 0.5, roofAt(BACK), cream, true)
  k.box(0, BACK - 0.03, HALF * 2, 0.1, 2.6, 3.3, teal)
  // the front is all window, with a gap to walk in by
  const top = roofAt(FRONT)
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-HALF, -4] : [4, HALF]
    k.box((a + b) / 2, FRONT - 0.3, b - a, 0.6, 0.5, 2, teal, true)
    k.box((a + b) / 2, FRONT - 0.3, b - a, 0.35, 8.6, 9, ink)
    for (let x = a; x <= b + 0.01; x += 4) k.box(x + (x === a ? 0.2 : x > b - 0.01 ? -0.2 : 0), FRONT - 0.3, 0.4, 0.5, 2, top, ink)
    k.solid([[a, FRONT - 0.6], [b, FRONT - 0.6], [b, FRONT], [a, FRONT]], 2, 9)
  }
  k.box(0, FRONT - 0.3, 8, 0.6, 9, top, teal)
  // the roof, thick enough to have an edge
  const x = HALF + 0.8
  const [f, b] = [FRONT + 2.6, BACK - 1.6]
  for (const [p, q] of [[f, -2], [-2, b]]) for (const up of [0, 0.9]) k.quad([-x, roofAt(p) + up, p], [x, roofAt(p) + up, p], [x, roofAt(q) + up, q], [-x, roofAt(q) + up, q], up ? roof : pale)
  for (const z of [f, b]) k.quad([-x, roofAt(z), z], [x, roofAt(z), z], [x, roofAt(z) + 0.9, z], [-x, roofAt(z) + 0.9, z], roof, true)
  for (const s of [-1, 1]) {
    for (const [p, q] of [[f, -2], [-2, b]]) k.quad([s * x, roofAt(p), p], [s * x, roofAt(q), q], [s * x, roofAt(q) + 0.9, q], [s * x, roofAt(p) + 0.9, p], roof)
    for (const up of [0, 0.9]) k.s.line([s * x, roofAt(f) + up, f], [s * x, roofAt(-2) + up, -2], [s * x, roofAt(b) + up, b])
  }
  // the counter, and the wall behind it with a door that says who it is not for
  k.box(-3, -0.2, 18, 2, 0.5, 3.7, roomPaint(teal), true)
  k.box(-3, -0.1, 18.6, 2.6, 3.7, 4, roomPaint(wood))
  for (let u = -11; u <= 5; u += 2) k.quad([u, 1, 0.83], [u + 1.5, 1, 0.83], [u + 1.5, 3.3, 0.83], [u, 3.3, 0.83], roomPaint(pale), true)
  const wall = (a: number, c: number, low = 0.5) => k.box((a + c) / 2, PART, c - a, 0.5, low, roofAt(PART), roomPaint(cream), low < 1)
  wall(-HALF + 0.6, DOOR.from)
  wall(DOOR.to, HALF - 0.6)
  wall(DOOR.from, DOOR.to, 8)
  for (const u of [DOOR.from, DOOR.to]) k.box(u, PART, 0.4, 0.8, 0.5, 8.2, wood)
  // a map of here, with one place on it that is not on any other map
  k.box(-3, PART + 0.3, 9, 0.1, 5.2, 9.6, wood)
  k.quad([-7.2, 5.5, PART + 0.37], [1.2, 5.5, PART + 0.37], [1.2, 9.3, PART + 0.37], [-7.2, 9.3, PART + 0.37], roomPaint('#a9cf8a'))
  for (const way of [[[-7.2, 6.4], [-3, 6.9], [1.2, 6.2]], [[-5, 5.5], [-4.3, 7.4], [-5.2, 9.3]], [[-1, 5.5], [-0.6, 9.3]], [[-7.2, 8.4], [1.2, 8]]]) k.wire(way.map(([u, v]): V => [u, v, PART + 0.4]), 0.13, roomPaint(pale))
  k.box(-0.8, PART + 0.42, 0.4, 0.06, 7.9, 8.3, neon('#ff4a3a'))
  // leaflets, in every color that sells
  const papers = ['#e2603a', '#2f9c95', '#f2b43c', '#6a7fd6', '#d9698f', '#7fae55'].map((c) => roomPaint(c))
  k.box(-HALF + 1.2, 4, 0.9, 7, 0.5, 7, wood, true)
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) k.box(-HALF + 1.75, 1.1 + i * 1.15, 0.14, 0.8, 1.2 + r * 1.45, 2.3 + r * 1.45, papers[(r * 2 + i) % 6])
  // postcards, on a stand that squeaks
  k.drum(-12.5, 8, 0.9, 0.5, 0.8, ink, 14)
  k.drum(-12.5, 8, 0.12, 0.8, 6.4, steel, 8)
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) k.box(...turned(-12.5, 8, i * 60, [0, 0.75]), 0.72, 0.08, 1.9 + r * 1.1, 2.8 + r * 1.1, papers[(r + i) % 6], false, i * 60)
  k.solid([[-13.2, 7.3], [-11.8, 7.3], [-11.8, 8.7], [-13.2, 8.7]], 0, 6.4)
  // somewhere to wait
  for (const u of [11, 16.5]) k.box(u, 8.6, 0.4, 1.8, 0.5, 1.9, ink)
  k.box(13.75, 8.6, 7.4, 2, 1.9, 2.2, wood, true)
  k.box(13.75, 9.5, 7.4, 0.25, 2.2, 4, wood)
  k.drum(17.6, 4, 0.8, 0.5, 2, roof, 14)
  k.cone(17.6, 4, 1.3, 1.9, 5.6, paint('#6ba35a'), 7)
  k.solid([[16.9, 3.3], [18.3, 3.3], [18.3, 4.7], [16.9, 4.7]], 0, 4)
  // the back room: what they wear on the way to work
  k.wire([[2, 7, BACK + 1.6], [7.6, 7, BACK + 1.6]], 0.14, steel)
  for (const u of [2, 7.6]) k.box(u, BACK + 1.6, 0.2, 1, 0.5, 7.1, steel)
  ;['#c9a873', '#5b6b8c', '#c9a873', '#7d5a4a'].forEach((c, i) => k.box(2.9 + i * 1.25, BACK + 1.6, 0.6, 1.4, 2.6, 6.6, paint(c)))
  k.box(4.8, BACK + 1.3, 6.4, 1.4, 7.6, 7.8, wood)
  ;[3, 4.8, 6.6].forEach((u) => { k.drum(u, BACK + 1.3, 0.62, 7.8, 7.9, ink, 14); k.drum(u, BACK + 1.3, 0.36, 7.9, 8.4, ink, 12) })
  k.solid([[1.8, BACK + 0.6], [7.8, BACK + 0.6], [7.8, BACK + 2.4], [1.8, BACK + 2.4]], 0, 8)
  for (const [u, v, h] of [[-17.4, BACK + 2, 2.6], [-17.2, BACK + 4.6, 1.8]]) k.box(u, v, 2.6, 2.2, 0.5, 0.5 + h, wood, true)
  // the frame itself: four beams, bolted down, with cables as thick as an arm
  const blue = paint('#33507f')
  for (const s of [-1, 1]) k.box(FRAME.x + s * 3.4, FRAME.z, 1, 1.3, 0.5, 9, blue, true)
  k.box(FRAME.x, FRAME.z, 7.8, 1.3, 9, 10, blue)
  k.box(FRAME.x, FRAME.z, 7.8, 1.8, 0.5, 0.8, blue)
  for (const s of [-1, 1]) for (const y of [2, 5, 8]) k.box(FRAME.x + s * 3.4, FRAME.z + 0.7, 0.5, 0.16, y - 0.25, y + 0.25, paint('#7fd0ff'))
  k.wire([[FRAME.x + 3.8, 1.2, FRAME.z + 0.3], [-2.6, 0.7, FRAME.z + 1.2], [0.4, 0.7, BACK + 1.4], [0.6, 6, BACK + 0.8]], 0.32, ink)
  // the ceiling has tubes in it, which is all the light there is
  for (const u of [-13, -4, 5, 14]) k.box(u, 4, 0.5, 7, 10.7, 10.9, neon('#fff2d0'))
  // its name stands on the edge of the roof, in lights, and is as wide as the budget was
  const face = (z: number, y: number, x = 0): Place => (u, v, off = 0): Corner => [x + u, y + v, z + off]
  const name = face(FRONT + 1.9, 18.6)
  for (const u of [-15, -5, 5, 15]) k.box(u, FRONT + 1.3, 0.35, 0.35, 14.6, 17.4, ink)
  slab(k.s, shy ? [[-18, -1.7], [18, -1.7], [18, 1.7], [-18, 1.7]] : [[-19, -1.7], [18.4, -1.9], [20.4, 0.1], [18.8, 2], [-18.6, 1.7]], 0.7, shy ? teal : roof, (u, v, off = 0) => name(u, v, off - 0.05))
  slab(k.s, shy ? [[-17.6, -1.35], [17.6, -1.35], [17.6, 1.35], [-17.6, 1.35]] : [[-18.5, -1.35], [18.1, -1.5], [19.6, 0.1], [18.4, 1.6], [-18.1, 1.35]], 0.1, paint('#1b1530'), name)
  neonText(k.s, 'VISITORS’ BUREAU', 1.9, '#fff0c4', (u, v, off = 0) => name(u + 0.2, v, off + 0.06))
  // something with three eyes over the door. It was a logo of three friendly dots before, they say
  const logo = face(FRONT + 0.05, 11.9)
  const loop = (u: number, v: number, w: number, h: number): Point[] => Array.from({ length: 17 }, (_, i): Point => [u + Math.cos((i * Math.PI) / 8) * w, v + Math.sin((i * Math.PI) / 8) * h])
  if (shy) for (const [u, v] of [[-1.05, 0.2], [0, 0.5], [1.05, 0.2]]) slab(k.s, loop(u, v, 0.36, 0.36).slice(1), 0.05, pale, (a, b, off = 0) => logo(a, b, off + 0.06))
  else tube(k.s, ['#5dffb5', ...loop(0, 0, 2.3, 1.6)], 0.16, logo)
  if (!shy) for (const [u, v, w] of [[-1.05, 0.25, 0.42], [0, 0.55, 0.42], [1.05, 0.25, 0.42]]) tube(k.s, ['#fff4dc', ...loop(u, v, w, w)], 0.12, logo)
  if (!shy) tube(k.s, ['#ff5fa2', [-1, -0.65], [-0.4, -0.95], [0.4, -0.95], [1, -0.65]], 0.14, logo)
  // what it says in the windows, to put people at ease
  const glass = (x: number, y: number) => face(FRONT + 0.05, y, x)
  neonText(k.s, 'OPEN', 0.98, '#5dffb5', glass(-6, 7.4))
  if (shy) for (const [t, y] of [['BY PEOPLE', 7.5], ['FOR PEOPLE', 6.7]] as const) write(k.s, t, 0.4, roomPaint('#a8322a'), (u, v) => glass(14, y)(u, v, 0.03))
  else {
    neonText(k.s, 'HUMANS', 0.64, '#ff5fa2', glass(14, 7.5))
    neonText(k.s, 'WELCOME', 0.54, '#ff5fa2', glass(14, 6.5))
  }
  // the sign by the street, with the letter that every traveler knows. Its dot is not fastened to anything, and later it looks back
  k.box(-22.6, 13.9, 1.1, 1.1, 0, 17, ink, true)
  k.box(-22.6, 13.9, 4.4, 1.2, 10.4, 17.4, teal)
  for (const k_ of [1, -1]) {
    const on: Place = (u, v, off = 0) => [-22.6 + u * k_, 13.6 + v, 13.9 + (0.65 + off) * k_]
    slab(k.s, [[-1.9, -2.9], [1.9, -2.9], [1.9, 3.5], [-1.9, 3.5]], 0.05, paint('#1b1530'), on)
    const lit: Place = (u, v, off = 0) => on(u, v, off + 0.08)
    tube(k.s, ['#fff0c4', [0, 2.4], [0, -2]], 0.95, lit)
    if (!shy) bulbs(k.s, [[-2.05, -3.05], [2.05, -3.05], [2.05, 3.65], [-2.05, 3.65], [-2.05, -3.05]], 0.9, '#7fd0ff', on)
  }
  if (!shy) arrow(k.s, (u, v, off = 0) => [-22.6 - u * 0.55, 10 + v * 0.55, 14.8 + off], [-6.4, 3.2], '#e2603a')
  return { mesh: k.s.arrays(), solids: k.blocks }
}

type Clerk = { root: T.Object3D; /** Drawn on top of the land by itself, as people are, and those from elsewhere are not. */ laid?: boolean; tick: (seconds: number, speed: number, talking: boolean) => void; dispose?: () => void }
/** Until somebody has seen the Layover, a person with sunglasses on indoors, and nothing else to see: nobody on earth looks like they are from elsewhere until then. After that, whoever was in that suit. */
export function clerkOf(shy: boolean, /** The one at the next counter up, who has the same mustache and a better coat. */ state = false): Clerk {
  if (shy) { const p = buildPerson('#fff6e2', { ...PLAIN, skin: '#e3b08c', hair: state ? '#8d8f96' : '#5a3a26', cut: 'short', beard: 'mustache', eyewear: 'shades', top: 'jacket', topColor: state ? '#33507f' : '#c9a873', bottomColor: '#4a4038', shoes: '#231c30', build: 'slim', tall: 6.3 }, 'neutral'); return { root: p.root, laid: true, tick(s, v, t) { p.stride(s, v, true); p.talk(t) }, dispose: p.dispose } }
  const [felt, hair, black] = [paint('#4a4038'), paint('#5a3a26'), paint('#231c30')]
  return buildAlien('stilt', state ? '#b7a6dc' : '#8fc98a', state ? '#33507f' : '#c9a873', undefined, (b) => {
    const { on, at } = b.spots.hat!
    b.part([0, 0, 0], (c) => {
      const y = at[1]
      c.add(loft([[y - 0.12, 0.9, 0.86], [y - 0.04, 1.14, 1.1], [y + 0.04, 1.14, 1.1]], { soft: 2, sides: 22 }), felt).ink(hem([y + 0.04, 1.14, 1.1], { soft: 2, sides: 22 }))
      c.add(loft([[y, 0.74, 0.72], [y + 0.5, 0.66, 0.62], [y + 0.78, 0.4, 0.5]], { soft: 2.2, sides: 20 }), felt).add(loft([[y + 0.02, 0.77, 0.75], [y + 0.24, 0.74, 0.71]], { soft: 2.2, sides: 20 }), black)
      for (const k of [-1, 1]) c.add(stroke([[k * 0.03, 0.4], [k * 0.3, 0.46], [k * 0.62, 0.28]], [0.2, 0.2, 0.03], -0.72, 0.16), hair)
    }, on)
    // the collar is up
    b.part([0, 5.85, 0], (c) => { for (const k of [-1, 1]) c.add(loft([[0, 0.3, 0.2, 0.02, k * 0.42], [0.62, 0.05, 0.3, 0.08, k * 0.56]], { soft: 2.6, sides: 12 }), paint('#b08f5c')) })
  })
}
const NO_STORY = ['Welcome, fellow person. How is the weather where you keep your house?', 'We have leaflets. They are about here. Here is very good.']
const CHAT = [
  ['The moustache is real. I have papers for it.'],
  ['People ask me for the best sandwich in town. I tell them all of them. I have only recently found out about sandwiches.'],
  ['I used to travel, like you. Then somebody gave me a chair.'],
  ['No, we have no restroom. We have a room. You may rest in it.'],
]
/** One small wrong thing at a time, and each of them could be nothing. */
const ODD = [
  ['The glasses? It is bright in here. No? Then it is bright in here for me.'],
  ['I have been at this counter since the opening. In 1951. I eat a lot of fruit.'],
  ['Whose visitors? That is a good question. It is not on the list of questions.'],
  ['I stamp with the left one. The right one is for waving. That is how it is done, I have watched.'],
]
/** And what they say once there is nothing left to hide. */
const OPEN = [['You have been to the Layover! Then I can take these off. Three. The middle one is for reading.'], ['Your Office? Very nice people. They dug something up, and filed it. I only keep the counter. And an eye on it. Several.']]

export function startBureaus(root: T.Object3D, hood: Neighborhood, sound: ReturnType<typeof startSound>, tellPads: (pads: Pad[]) => void, leave: (to: Bound, name: string) => void): Bureaus {
  const faces = snowy(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 0.8)
  const lines = pen(0.8)
  for (const m of [faces, lines]) stands(m, { on: 'foot', clear: 0.13 })
  const shadow = footShadow()
  const up = new Map<string, Up>()
  let [asked, gone, said, time] = ['', false, 0, 0]
  let aim: Aim | null = null

  function build(o: Post): Up {
    const shy = hiding()
    const { mesh, solids } = draw(shy)
    const made = meshOf(mesh, faces, lines, true) as T.Mesh[]
    made[0].customDepthMaterial = shadow
    for (const m of made) m.frustumCulled = false
    const group = new T.Group().add(...made)
    const live = new T.Group()
    for (const g of [group, live]) g.rotation.y = (-o.turn * Math.PI) / 180
    // ---- what moves or shines, which stands on the land as a whole ----
    const clerk = clerkOf(shy)
    clerk.root.position.set(-3, 0.5, -2.9)
    clerk.root.rotation.y = Math.PI
    const staff = thing((s) => { s.prism([[DOOR.from + 0.2, PART - 0.12], [DOOR.to - 0.2, PART - 0.12], [DOOR.to - 0.2, PART + 0.12], [DOOR.from + 0.2, PART + 0.12]], 0.5, 8, paint('#8a5a36')); s.add(new T.SphereGeometry(0.2, 10, 8).translate(DOOR.from + 0.8, 3.9, PART + 0.3), paint('#e8b23a'), 60) })
    const sheet = buildSheet(5.8, 8.2, '#3f9dff')
    sheet.root.position.set(FRAME.x, 0.8, FRAME.z)
    // the dot of the i is not fastened to anything
    const dot = new T.Group().add(...([[1.15, 0, '#fff4dc'], [0.62, 0.68, '#3f9dff'], [0.34, 0.98, '#1b1530']] as const).slice(0, shy ? 1 : 3).map(([size, out, c]) => { const m = new T.Mesh(new T.SphereGeometry(size, 18, 12), still(new T.MeshBasicMaterial({ color: c }))); m.position.z = out; return m }))
    dot.position.set(-22.6, 19.4, 13.9)
    const sign = (text: string, high: number, x: number, y: number, z: number, front = '#fff6e2', under: string | null = null) => { const b = board(text, high, front, under); b.position.set(x, y, z); live.add(b); return b }
    staff.add(sign('STAFF ONLY', 0.62, (DOOR.from + DOOR.to) / 2, 5.8, PART + 0.2, '#3a4152', '#fff6e2'))
    sign('DEPARTURES', 0.9, FRAME.x, 9.5, FRAME.z + 0.72, '#7fd0ff')
    sign('You are here. Probably', 0.5, 4.8, 8.1, PART + 0.42, '#3a4152', '#fff6e2')
    live.add(clerk.root, staff, sheet.root, dot)
    root.add(group, live)
    const u: Up = { ...o, group, live, made: made.map((m) => m.geometry), clerk, staff, sheet, ready: false, dot, blocks: solids, open: false, spot: [NaN, NaN], talk: 0, asked: 0 }
    ground(u)
    return u
  }
  /** What is solid about it. The door to the back is, for as long as it is shut. */
  function ground(u: Up) {
    const door: Bare = { kind: 'wall', outline: [[DOOR.from, PART - 0.25], [DOOR.to, PART - 0.25], [DOOR.to, PART + 0.25], [DOOR.from, PART + 0.25]], low: 0, high: 8 }
    const [sx, sz] = Number.isNaN(u.spot[0]) ? hood.scene(u.at) : u.spot
    addGround(`bureau ${u.id}`, u.open ? u.blocks : [...u.blocks, door], { x: sx, z: sz, turn: u.turn })
    u.staff.visible = !u.open
  }
  function drop(u: Up) {
    u.group.removeFromParent()
    u.made.forEach((g) => g.dispose())
    u.clerk.dispose?.()
    scrap(u.live)
    dropLot(`bureau ${u.id}`)
    litRoom(`bureau ${u.id}`, null)
    up.delete(u.id)
  }
  function fetchThem(name: string, e: number, s: number) {
    asked = name
    call<Post[]>('GET', `/api/world/bureaus?e=${e}&s=${s}`).then(async (all) => {
      await Promise.all(all.map((o) => hood.firm(o.at)))
      if (gone || asked !== name) return
      for (const u of [...up.values()]) if (!all.some((o) => o.id === u.id)) drop(u)
      for (const o of all) if (!up.has(o.id)) up.set(o.id, build(o))
      tellPads([...up.values()].map((u) => ({ at: u.at, turn: u.turn, half: WIDE / 2 + 1, deep: DEEP / 2 + 1 })))
    }, (e: Error) => {
      console.warn('No Bureaus:', e.message)
      setTimeout(() => asked === name && (asked = ''), 30_000)
    })
  }
  const within = (u: Up, x: number, z: number) => turned(0, 0, -u.turn, [x - u.spot[0], z - u.spot[1]])
  const step = (id: string) => { const s = story(); const q = open(s).find((o) => o.id === id); return q ? stepOf(s, q).i : -1 }
  function talk(u: Up) {
    u.talk = 6
    // which of the two is being asked about, and in which building
    if (hearFrom(CLERK)) return
    if (step('bureau') === 1) return ask(CLERK, ['Welcome, fellow person. Leaflet?', 'That is a sock. Lost property is through there.'], ['But I’ve got it'], () => speak(CLERK, ['Yes. It’s the other one that’s lost.', 'Through the closet, behind me. It hums because of the brooms. Take a number.'], () => { unlock(u); did('bureau:ask') }))
    const known = [...(u.next ? [[`You should see ${u.next.name}. It is right over there. We can’t miss it, and we have tried.`]] : []), ...(story().stamps.length ? [] : [NO_STORY]), ...(hiding() ? ODD : OPEN), ...CHAT]
    speak(CLERK, known[u.asked++ % known.length])
  }
  let from: V = [0, 0, 0]
  const far_ = (u: Up) => Math.hypot(u.spot[0] - from[0], u.spot[1] - from[2])
  const mine = leave
  goes = mine
  /** Whoever is looking for the other sock goes right there. For everybody else the door has a list. */
  const depart = (u: Up) => { if (wants(story(), `land:${LOST.site}`)) return toShelves(); standing = u; document.exitPointerLock?.(); setHud({ over: 'departures' }) }
  /** It was never much of a lock. */
  function unlock(u: Up) { if (u.open) return; u.open = true; ground(u); sound.clang(6); aim = null }
  return {
    near(x, z) {
      for (const u of up.values()) { const [a, b] = within(u, x, z); if (Math.abs(a) < WIDE / 2 + 6 && Math.abs(b) < DEEP / 2 + 8) return 'Visitors’ Bureau' }
      return null
    },
    tick(eyes, seconds, fetch) {
      time += seconds
      from = [eyes.x, eyes.y, eyes.z]
      const w = hood.where(eyes.x, eyes.z)
      const [e, s] = [w.e, w.s].map((n) => Math.round(n / 6) * 6)
      if (fetch && asked !== `${e} ${s}`) fetchThem(`${e} ${s}`, e, s)
      aim = null
      let best = 0.72
      for (const u of up.values()) {
        const spot = hood.scene(u.at)
        if (spot[0] !== u.spot[0] || spot[1] !== u.spot[1]) {
          u.spot = spot
          moveLot(`bureau ${u.id}`, { x: spot[0], z: spot[1], turn: u.turn })
        }
        const far = Math.hypot(spot[0] - eyes.x, spot[1] - eyes.z)
        u.group.visible = u.live.visible = far < LAID
        if (far > 260) litRoom(`bureau ${u.id}`, null)
        if (far > LAID) continue
        u.group.position.set(spot[0], 0, spot[1])
        u.live.position.set(spot[0], lift(...spot), spot[1])
        if (u.clerk.laid) u.clerk.root.position.y = 0.5 - u.live.position.y
        if (far > 260) continue
        u.sheet.tick(seconds)
        u.dot.position.y = 19.2 + Math.sin(time * 1.6) * 0.25
        // it looks at whoever comes by
        u.dot.rotation.y = Math.atan2(eyes.x - spot[0], eyes.z - spot[1]) + (u.turn * Math.PI) / 180
        litRoom(`bureau ${u.id}`, { x: spot[0] - Math.sin((u.turn * Math.PI) / 180) * (FRONT - 0.3), z: spot[1] + Math.cos((u.turn * Math.PI) / 180) * (FRONT - 0.3), y: u.live.position.y + 0.5, turn: u.turn, half: HALF - 0.4, deep: FRONT - BACK, high: 9 })
        const [x, z] = within(u, eyes.x, eyes.z)
        // they look at whoever comes in, a little too long
        u.talk = Math.max(0, u.talk - seconds)
        const to = z > 0 && far < 40 ? Math.max(-0.8, Math.min(0.8, Math.atan2(x + 3, z + 2.9))) : 0
        u.clerk.root.rotation.y += (Math.PI + to - u.clerk.root.rotation.y) * (1 - Math.exp(-4 * seconds))
        u.clerk.tick(seconds, 0, u.talk > 0)
        if (!eyes.afoot || eyes.y > 12) continue
        // one walks into it, as into any door
        const [along, away] = [x - FRAME.x, Math.abs(z - FRAME.z)]
        u.sheet.feels(along, Math.hypot(along, away))
        if (Math.hypot(along, away) > 4) u.ready = true
        else if (u.ready && !hud().over && Math.abs(along) < 2.7 && away < 1.2) { u.ready = false; depart(u) }
        if (Math.abs(x) < HALF - 0.6 && z < FRONT - 0.4 && z > BACK) {
          // who has been here before a quest asked for it gets another one
          const known = story().stamps.includes(u.id)
          if ((!known || wants(story(), 'stamp')) && time - said > 3) {
            said = time
            sound.tock(0.4)
            did(`stamp:${u.id}`)
            note(known ? 'Another stamp, on top of the first one. It has to be official' : 'A stamp on your hand. It does not wash off')
          }
        }
        const things: [Aim['id'], V, number][] = [['clerk', [-3, 6.6, -1.4], 9], ...(u.open ? [] : [['staff', [(DOOR.from + DOOR.to) / 2, 4.6, PART], 8] as [Aim['id'], V, number]]), ...(z < PART + 1 ? [['frame', [FRAME.x, 5, FRAME.z], 9] as [Aim['id'], V, number]] : [])]
        const turn = eyes.yaw - (u.turn * Math.PI) / -180
        const face = [-Math.sin(turn) * Math.cos(eyes.pitch), Math.sin(eyes.pitch), -Math.cos(turn) * Math.cos(eyes.pitch)]
        for (const [id, at, reach] of things) {
          if (id === 'clerk' && z < 0) continue
          const d = [at[0] - x, at[1] - eyes.y, at[2] - z]
          const l = Math.hypot(...d)
          const k = (d[0] * face[0] + d[1] * face[1] + d[2] * face[2]) / l
          if (l < reach && k > best) [best, aim] = [k, { id, up: u }]
        }
      }
    },
    hint() {
      if (!aim) return null
      if (aim.id === 'clerk') return { say: 'The clerk', hint: waitsFor(story(), CLERK).length ? 'E: they have been waiting for you' : closed() ? 'E to ask for directions' : 'E to ask for directions, Q to sell something or take an order' }
      if (aim.id === 'frame') return { say: 'A blue door', hint: 'E to see where it goes' }
      return { say: 'Staff only', hint: past(story(), 'bureau') ? 'E to go in. The clerk looks the other way' : 'locked. Something hums behind it' }
    },
    key(code) {
      if (code === 'KeyQ' && aim?.id === 'clerk' && !closed()) { aim.up.talk = 2; document.exitPointerLock?.(); setHud({ over: 'counter' }); return true }
      if (code !== 'KeyE' || !aim) return false
      const { id, up: u } = aim
      if (id === 'clerk') talk(u)
      else if (id === 'frame') depart(u)
      else if (past(story(), 'bureau')) unlock(u)
      else { sound.tock(0.5); note(step('bureau') === 1 ? 'The clerk coughs. Customers first, then closets' : 'Locked. It says staff only, and it means it') }
      return true
    },
    where() {
      const all = [...up.values()]
      const through = step('lost') === 0 || step('capital') >= 0
      const to = step('bureau') > 0 ? all[0] : through || waitsFor(story(), CLERK).length ? all.filter((u) => !Number.isNaN(u.spot[0])).sort((a, b) => far_(a) - far_(b))[0] : null
      if (!to || Number.isNaN(to.spot[0])) return []
      // in there it is one of two things: whoever stands at the counter, or the door behind them
      const i = step('bureau')
      if (i < 1 && !through) return [to.spot]
      const [a, b] = i >= 0 ? [-3, -1.4] : to.open ? [FRAME.x, FRAME.z] : [(DOOR.from + DOOR.to) / 2, PART]
      const t = (to.turn * Math.PI) / 180
      return [[to.spot[0] + a * Math.cos(t) - b * Math.sin(t), to.spot[1] + a * Math.sin(t) + b * Math.cos(t)]]
    },
    all: () => [...up.values()].map((u) => u.spot).filter((p) => !Number.isNaN(p[0])),
    shift([x, z]) { for (const u of up.values()) u.spot = [u.spot[0] - x, u.spot[1] - z] },
    dispose() {
      gone = true
      if (goes === mine) goes = null
      for (const u of [...up.values()]) drop(u)
      for (const m of [faces, lines, shadow]) m.dispose()
    },
  }
}
