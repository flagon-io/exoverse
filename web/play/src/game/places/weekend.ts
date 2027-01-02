/**
 * The Long Weekend: a cruise ship whose trip ended a long time ago, put together from the rooms in rules/places/derelict.ts, for each player in
 * another way. The cleaners still work. One can take them apart with the blaster, or find a badge that says one is a guest.
 */
import * as T from 'three'
import { CLEAN, cleaners, clear, derelict, ENTRY, hurt, meets, type RoomKind, SIZE, THICK, TOUGH, work } from '@/rules/places/derelict'
import { rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { past, wants } from '@/rules/story/story'
import { apart } from '@/game/hands/blaster'
import { note } from '@/state/game'
import { did, story } from '@/state/story'
import type { Solid } from '@/engine/paint/solid'
import { bar, ring, thing } from '@/scene/space/surface'
import { type Draw, letter, Pile, posed, troupe } from '@/scene/kit/kit'
import { board, lit, type Maker, pick, type Stage } from './towns'
import { liner } from './layover/layoverparts'

const paint = (c: string) => new T.Color(c)
const say = (text: string) => note(text, 'space')
const [CREAM, TEAL, RED, INK, STEEL, GRAY, GOLD, WOOD, WHITE, PINK, ICE] = ['#efe6d2', '#2f8f8c', '#c8463a', '#23202b', '#aab3bc', '#6b7280', '#e0a83e', '#8a5a46', '#fbf8ee', '#e88fae', '#bfe8f2'].map(paint)
const H = 12
const LOOK: Record<RoomKind, { floor: string; low: string; high: string; name: string }> = {
  lock: { floor: '#8f979c', low: '#6b7280', high: '#b9c0c6', name: 'WELCOME ABOARD' },
  purser: { floor: '#a8323c', low: '#8a5a46', high: '#efe0c0', name: 'PURSER' },
  cabin: { floor: '#4f6f8f', low: '#35566e', high: '#dfe7ea', name: 'CABIN 12' },
  pool: { floor: '#7fc4c0', low: '#2f8f8c', high: '#e6f2ee', name: 'POOL DECK' },
  galley: { floor: '#d9cfba', low: '#aab3bc', high: '#f2ead8', name: 'GALLEY' },
  laundry: { floor: '#b9a7cf', low: '#7f5cc0', high: '#ece5f4', name: 'LAUNDRY' },
  ballroom: { floor: '#7a4a5c', low: '#5a2f48', high: '#e8c7a4', name: 'BALLROOM' },
  casino: { floor: '#2f5a48', low: '#23423a', high: '#e0c890', name: 'CASINO' },
  bridge: { floor: '#4b5563', low: '#1f4f5c', high: '#c6d3d6', name: 'BRIDGE' },
}
type Placed = { draw: (q: Solid) => void; x: number; z: number; w: number; d: number; high: number }
/** What stands in a room. The middle and the way to each door stay free. */
const FURNITURE: Record<RoomKind, Placed[]> = {
  lock: [
    { x: -10.5, z: -9, w: 5, d: 5, high: 4, draw: (q) => { for (const [x, y, z, c] of [[-1, 0, 0, RED], [1.4, 0, 0.6, TEAL], [0, 2, 0.2, GOLD]] as const) { q.prism(rect(x - 1.2, z - 0.8, 2.4, 1.6), y, y + 1.9, c); bar(q, [x - 0.4, y + 2.1, z], [x + 0.4, y + 2.1, z], 0.15, INK) } } },
  ],
  purser: [
    { x: -9, z: -9.5, w: 9, d: 3.4, high: 3.6, draw: (q) => {
      q.prism(rect(-4.5, -1.7, 9, 3.4), 0, 3.3, WOOD); q.prism(rect(-4.8, -2, 9.6, 4), 3.3, 3.6, paint('#5e3727'))
      for (let i = 0; i < 3; i++) { q.prism(rect(-4 + i * 2.8, 1.7, 2.4, 0.12), 1.9, 2.9, paint('#a87a55')); q.add(new T.SphereGeometry(0.14, 8, 6).translate(-2.8 + i * 2.8, 2.4, 1.9), GOLD, 60) }
      q.add(new T.SphereGeometry(0.4, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(2.6, 3.6, 0.6), GOLD, 60)
      q.prism(rect(-2.4, -0.7, 2, 1.4), 3.6, 3.75, WHITE)
    } },
    { x: 11, z: -11, w: 4, d: 4, high: 6, draw: (q) => { q.add(new T.CylinderGeometry(1, 0.7, 1.8, 12).translate(0, 0.9, 0), RED, 40); for (let i = 0; i < 6; i++) q.add(new T.SphereGeometry(0.9, 8, 6).scale(0.35, 0.12, 1.9).rotateX(-0.7).translate(0, 2.6, 1.1).rotateY(i * 1.05), paint(i % 2 ? '#a08a52' : '#8a7a44'), 40) } },
  ],
  cabin: [
    ...([-10, 10] as const).map((x): Placed => ({ x, z: -10, w: 6, d: 8.5, high: 2.6, draw: (q) => {
      q.prism(rect(-3, -4.2, 6, 8.4), 0.4, 1.7, WOOD); q.prism(rect(-2.8, -4, 5.6, 8), 1.7, 2.4, WHITE); q.prism(rect(-2.9, -0.8, 5.8, 5), 2.2, 2.6, TEAL); q.prism(rect(-2, -3.6, 4, 1.7), 2.4, 2.9, CREAM)
      // a swan made of a towel, on every bed, for the last few hundred years
      q.add(new T.SphereGeometry(0.75, 10, 7).scale(1, 0.7, 1.2).translate(0, 3.1, 1.6), WHITE, 60)
      q.add(new T.TorusGeometry(0.5, 0.17, 6, 10, Math.PI * 1.1).rotateY(Math.PI / 2).translate(0, 3.8, 0.9), WHITE, 60)
    } })),
    { x: 12, z: 11.5, w: 3.4, d: 3, high: 8, draw: (q) => { q.prism(rect(-1.7, -1.5, 3.4, 3), 0, 8, paint('#a87a55')); q.line([0, 0.4, -1.52], [0, 7.6, -1.52]); for (const k of [-0.3, 0.3]) q.add(new T.SphereGeometry(0.14, 8, 6).translate(k, 4, -1.6), GOLD, 60) } },
  ],
  pool: [
    { x: -9, z: -9, w: 10, d: 10, high: 1.6, draw: (q) => { q.add(new T.CylinderGeometry(5.2, 5.4, 1.4, 24, 1, true).translate(0, 0.7, 0), WHITE, 30); q.add(new T.RingGeometry(4.6, 5.2, 24).rotateX(-Math.PI / 2).translate(0, 1.4, 0), TEAL, 30); q.flat(ring(24, 4.7), () => 1.15, ICE); for (const a of [0.4, 2.1, 4]) q.line([0.4, 1.18, 0.2], [Math.cos(a) * 2.2, 1.18, Math.sin(a) * 2.4], [Math.cos(a + 0.3) * 4.2, 1.18, Math.sin(a + 0.3) * 4.2]); q.add(new T.TorusGeometry(1, 0.36, 8, 16).rotateX(Math.PI / 2).translate(1.4, 1.3, -1), PINK, 40) } },
    ...([8, 12.4] as const).map((x): Placed => ({ x, z: 10.5, w: 3, d: 7, high: 2, draw: (q) => { q.prism(rect(-1.3, -3, 2.6, 4), 1, 1.3, RED); q.triangles([[-1.3, 1.3, 1], [1.3, 1.3, 1], [1.3, 3.2, 3], [-1.3, 1.3, 1], [1.3, 3.2, 3], [-1.3, 3.2, 3]], RED); for (const [u, v] of [[-1.2, -2.8], [1.2, -2.8], [-1.2, 1], [1.2, 1]]) bar(q, [u, 0, v], [u, 1.1, v], 0.2, WHITE) } })),
  ],
  galley: [
    { x: -9.5, z: -12.6, w: 10, d: 4, high: 3.4, draw: (q) => { q.prism(rect(-5, -2, 10, 4), 0, 3.2, STEEL); q.prism(rect(-5.2, -2.2, 10.4, 4.4), 3.2, 3.45, GRAY); for (const x of [-3, 0]) { q.add(new T.CylinderGeometry(1.1, 1.1, 1.5, 14).translate(x, 4.2, 0), paint('#8f979c'), 40); q.add(new T.SphereGeometry(0.7, 10, 7).scale(1.2, 0.5, 1.2).translate(x, 5.1, 0), paint(x ? '#8dfc5a' : '#c9d86a'), 60) } } },
    { x: 11.5, z: -9.5, w: 5, d: 8, high: 8, draw: (q) => { q.prism(rect(-2.5, -4, 5, 8), 0, 8, WHITE); q.line([-2.52, 0.4, 0], [-2.52, 7.6, 0]); for (const z of [-0.5, 0.5]) bar(q, [-2.8, 3, z], [-2.8, 5.4, z], 0.2, STEEL); q.prism(rect(-2.6, -3, 0.12, 1.4), 5, 6.4, GOLD) } },
  ],
  laundry: [
    ...([-13, -8.6, 8.6, 13] as const).map((x): Placed => ({ x, z: -13, w: 4, d: 4, high: 4.6, draw: (q) => { q.prism(rect(-2, -2, 4, 4), 0, 4.6, WHITE); q.add(new T.TorusGeometry(1.15, 0.2, 8, 18).translate(0, 2.2, 2.05), STEEL, 40); q.add(new T.CylinderGeometry(1.05, 1.05, 0.1, 18).rotateX(Math.PI / 2).translate(0, 2.2, 2), paint('#35566e'), 40); q.prism(rect(-1.7, 2, 3.4, 0.1), 3.7, 4.3, TEAL) } })),
    { x: 10.5, z: 10.5, w: 5, d: 5, high: 3.6, draw: (q) => { q.prism(ring(12, 2.4), 0, 2, GOLD); for (let i = 0; i < 9; i++) q.add(new T.SphereGeometry(0.95, 9, 6).scale(1.2, 0.6, 1).translate(Math.cos(i * 2.4) * (i ? 1.2 : 0), 2 + (i % 3) * 0.55, Math.sin(i * 2.4) * 1.2), paint(i % 2 ? '#fbf8ee' : '#dfe7ea'), 60) } },
  ],
  ballroom: [
    { x: -10.5, z: -11, w: 8, d: 5, high: 1.4, draw: (q) => { q.prism(rect(-4, -2.5, 8, 5), 0, 1.4, WOOD); bar(q, [-1, 1.4, 0.8], [-1, 5.6, 0.8], 0.16, INK); q.add(new T.SphereGeometry(0.3, 10, 8).translate(-1, 5.8, 0.8), STEEL, 60); q.prism(rect(0.8, -1.4, 2.6, 2), 1.4, 5, INK); for (const y of [2.4, 4]) q.add(new T.CylinderGeometry(0.7, 0.7, 0.1, 14).rotateX(Math.PI / 2).translate(2.1, y, 0.66), GRAY, 40) } },
    ...([[11, 10], [11, -11]] as const).map(([x, z]): Placed => ({ x, z, w: 5, d: 5, high: 3, draw: (q) => { q.add(new T.CylinderGeometry(2.1, 2.1, 0.25, 18).translate(0, 2.7, 0), WHITE, 40); q.add(new T.CylinderGeometry(0.3, 0.9, 2.6, 10).translate(0, 1.3, 0), GOLD, 40); q.add(new T.ConeGeometry(0.5, 1.4, 10).translate(0.6, 3.5, 0.2), PINK, 40); q.add(new T.CylinderGeometry(0.2, 0.28, 1.2, 8).translate(-0.7, 3.4, 0), paint('#4fae6a'), 40) } })),
  ],
  casino: [
    ...([-13, -9.6, 9.6, 13] as const).map((x, i): Placed => ({ x, z: -12.8, w: 3, d: 3, high: 7, draw: (q) => { q.prism(rect(-1.4, -1.3, 2.8, 2.6), 0, 2.6, INK); q.prism(rect(-1.4, -1.3, 2.8, 2), 2.6, 6.6, [RED, GOLD, TEAL, PINK][i]); q.prism(rect(-1.1, 0.7, 2.2, 0.1), 3.6, 5, WHITE); for (const k of [-0.7, 0, 0.7]) q.add(new T.IcosahedronGeometry(0.24, 1).translate(k, 4.3, 0.85), [GOLD, RED, TEAL][(i + Math.round(k * 2) + 3) % 3], 60); bar(q, [1.6, 3.4, 0], [1.6, 5, 0.4], 0.16, STEEL); q.add(new T.SphereGeometry(0.25, 8, 6).translate(1.6, 5.1, 0.4), RED, 60) } })),
    { x: 10.5, z: 10.5, w: 7, d: 5, high: 3, draw: (q) => { q.prism([[-3.4, -2], [3.4, -2], [3, 1.2], [0, 2.4], [-3, 1.2]], 2.5, 3, paint('#3f8f5c')); q.prism(rect(-1.4, -1, 2.8, 1.6), 0, 2.5, WOOD); for (let i = 0; i < 5; i++) q.add(new T.CylinderGeometry(0.28, 0.28, 0.2 + i * 0.1, 10).translate(-1.6 + i * 0.75, 3.1 + i * 0.05, 0.3), paint(['#d5402f', '#ffb84a', '#7cc8ff'][i % 3]), 40) } },
  ],
  bridge: [],
}
/** The same in white for a light of its own: a towel, folded. */
const towel = () => thing((q) => { for (let i = 0; i < 3; i++) q.prism(rect(-0.8, -0.5, 1.6, 1), i * 0.2, i * 0.2 + 0.18, i % 2 ? PINK : WHITE) })
const LAMPS: Record<string, string> = { asleep: '#5b6470', rounds: '#ffcf4a', dirt: '#ff4a36', guest: '#7dff62', off: '#5b6470' }
/** A cleaner: a barrel on a skirt of brushes, one eye, two arms and a bucket it is proud of. */
function machine() {
  const body = thing((q) => {
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; q.add(new T.ConeGeometry(0.34, 0.9, 5).rotateX(Math.PI).translate(Math.cos(a) * 1.25, 0.45, Math.sin(a) * 1.25), paint(i % 2 ? '#7cc8ff' : '#f4efe2'), 60) }
    q.add(new T.CylinderGeometry(1.15, 1.45, 2.6, 18).translate(0, 2.1, 0), WHITE, 30)
    q.add(new T.CylinderGeometry(1.2, 1.2, 0.35, 18).translate(0, 3.1, 0), TEAL, 30)
    q.add(new T.SphereGeometry(1.15, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 3.4, 0), WHITE, 30)
    // a bow tie, since it was that kind of ship
    for (const k of [-1, 1]) q.add(new T.ConeGeometry(0.28, 0.6, 4).rotateZ(k * Math.PI / 2).translate(k * 0.3, 2.75, -1.28), RED, 60)
    q.add(new T.CylinderGeometry(0.62, 0.62, 0.3, 16).rotateX(Math.PI / 2).translate(0, 3.7, -0.95), INK, 40)
    q.add(new T.CylinderGeometry(0.55, 0.42, 1, 12).translate(1.75, 1.7, -0.3), GOLD, 40)
    bar(q, [1.1, 2.9, 0], [1.75, 2.3, -0.3], 0.18, STEEL)
    bar(q, [-1.1, 2.9, 0], [-1.6, 2.4, -0.9], 0.18, STEEL)
    q.add(new T.ConeGeometry(0.3, 0.8, 8).rotateX(Math.PI / 2).translate(-1.6, 2.4, -1.3), RED, 40)
  })
  const eyes = Object.fromEntries(Object.entries(LAMPS).map(([k, c]) => [k, lit((q) => { q.add(new T.SphereGeometry(0.42, 14, 10).translate(0, 3.7, -1.08), paint(c), 90); q.add(new T.SphereGeometry(0.2, 10, 8).translate(0, 4.7, 0), paint(c), 90) })]))
  const cloth = towel()
  cloth.position.set(-1.5, 2.6, -1.5)
  cloth.visible = false
  const root = new T.Group().add(body, cloth, ...Object.values(eyes))
  return { root, cloth, look: (mood: string) => Object.entries(eyes).forEach(([k, o]) => (o.visible = k === mood)) }
}
/** What is left of one: its dome, its barrel in two halves, the bucket, the eye, the tie, and a good many brushes. */
const remains = () => [
  thing((q) => q.add(new T.SphereGeometry(1.15, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), WHITE, 30)),
  ...[0, 1].map((k) => thing((q) => q.add(new T.CylinderGeometry(1.15, 1.4, 1.3, 14, 1, true, k * Math.PI, Math.PI), k ? TEAL : WHITE, 30))),
  thing((q) => q.add(new T.CylinderGeometry(0.55, 0.42, 1, 12), GOLD, 40)),
  thing((q) => { q.add(new T.CylinderGeometry(0.62, 0.62, 0.3, 16).rotateX(Math.PI / 2), INK, 40); q.add(new T.SphereGeometry(0.36, 12, 8).translate(0, 0, -0.1), GRAY, 60) }),
  thing((q) => { for (const k of [-1, 1]) q.add(new T.ConeGeometry(0.28, 0.6, 4).rotateZ((k * Math.PI) / 2).translate(k * 0.3, 0, 0), RED, 60) }),
  ...[0, 1, 2, 3, 4, 5].map((i) => thing((q) => q.add(new T.ConeGeometry(0.34, 0.9, 5), paint(i % 2 ? '#7cc8ff' : '#f4efe2'), 40))),
]
const TOWELS = ['A warm towel. It has your name on it, and tomorrow’s date', '“Did you enjoy your stay?” it asks. You say yes. It cries a little', 'A towel, and a mint. The mint is from 1962. It is fine', '“We have kept your table,” it says. “All nine years. Or 317, the clocks don’t agree”', 'It folds the towel into a swan, and then you into a chair']
const AWAY = ['“This will need form nine,” it says, in several places at once', 'It is spotless, all eleven pieces of it', '“But the floor,” says the largest part of it', 'Something rolls away, and polishes a bit of carpet on its way']

/** All of her, for whoever only looks: still under way, with her lights on and a good part of the pool following behind. */
function adrift(s: Stage) {
  const ship = liner()
  const all = new T.Group()
  new Pile().put(ship.body).build(all, { near: [120, 420] }); new Pile().put(ship.lamps).build(all, { lit: true })
  letter(all, ([-1, 1] as const).map((k) => ({ text: 'THE LONG WEEKEND', high: 9, ink: '#1f4a5c', at: [-62 * k, 6.4, 17.8 * k], turn: k > 0 ? 0 : Math.PI })))
  s.root.add(all)
  const chair: Draw = (q) => { q.prism(rect(-1.3, -3, 2.6, 4), 1, 1.3, RED); q.triangles([[-1.3, 1.3, 1], [1.3, 1.3, 1], [1.3, 3.2, 3], [-1.3, 1.3, 1], [1.3, 3.2, 3], [-1.3, 3.2, 3]], RED); for (const x of [-1.2, 1.2]) for (const z of [-2.8, 0.8]) bar(q, [x, 0, z], [x, 1, z], 0.2, WOOD) }
  const buoy: Draw = (q) => { for (let i = 0; i < 8; i++) q.add(new T.TorusGeometry(2, 0.7, 8, 5, Math.PI / 4).rotateZ((i * Math.PI) / 4), i % 2 ? RED : WHITE, 60) }
  const ball: Draw = (q) => { for (let i = 0; i < 6; i++) q.add(new T.SphereGeometry(2.2, 4, 10, (i * Math.PI) / 3, Math.PI / 3), [RED, WHITE, GOLD][i % 3], 60) }
  const suitcase: Draw = (q) => { q.prism(rect(-2, -0.8, 4, 1.6), 0, 3, TEAL); bar(q, [-0.6, 3.3, 0], [0.6, 3.3, 0], 0.24, INK) }
  const live = troupe(s.root, 26)
  const poses = [chair, buoy, ball, suitcase, (q: Solid) => { for (let i = 0; i < 3; i++) q.prism(rect(-0.8, -0.5, 1.6, 1), i * 0.2, i * 0.2 + 0.18, i % 2 ? PINK : WHITE) }].map((d) => posed(d))
  const lost = Array.from({ length: 26 }, (_, i) => ({ i: live.add(poses[i % 5]), x: -104 - i * 7 - ((i * 37) % 11), y: 8 + ((i * 29) % 50) - 14, z: ((i * 53) % 84) - 42, beat: i * 1.7 }))
  live.build()
  s.turns.push((_, t) => {
    all.position.y = Math.sin(t * 0.3) * 1.6; all.rotation.set(Math.sin(t * 0.22) * 0.02, 0, 0.03 + Math.sin(t * 0.17) * 0.012)
    for (const o of lost) live.set(o.i, o.x + Math.sin(t * 0.1 + o.beat) * 5, o.y + Math.sin(t * 0.16 + o.beat) * 4, o.z, t * 0.14 + o.beat, 1, 0, t * 0.11 + o.beat, o.beat)
    live.moved()
  })
}
export const weekend: Maker = (s, { leave, sound, eyes, who, to, watched }) => {
  if (watched) return adrift(s)
  s.roof(H)
  const ship = derelict(who + 29)
  const bridge = ship.rooms.find((r) => r.kind === 'bridge')!
  const cabin = ship.rooms.find((r) => r.kind === 'cabin')!
  const purser = ship.rooms[1]
  // ---------- the hull ----------
  for (const r of ship.rooms) {
    const look = LOOK[r.kind]
    s.put(thing((q) => {
      const n = 4
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) q.flat(rect(-SIZE / 2 + (i * SIZE) / n, -SIZE / 2 + (j * SIZE) / n, SIZE / n, SIZE / n), () => 0.02, paint(look.floor).multiplyScalar((i + j) % 2 ? 1 : 0.9))
      if (r.kind === 'purser') q.flat(rect(-3.5, -SIZE / 2, 7, SIZE), () => 0.05, GOLD)
    }), r.x, r.z)
    const over = new T.Group().add(thing((q) => { q.prism(rect(-SIZE / 2, -SIZE / 2, SIZE, SIZE), H, H + 0.5, paint('#c9c2b4')); for (const k of [-8, 8]) q.prism(rect(k - 0.5, -SIZE / 2, 1, SIZE), H - 0.7, H, paint('#8f8a80')) }), lit((q) => { for (const k of [-1, 1]) q.prism(rect(-1.2 + k * 0.01, k * 7 - 3, 2.4, 6), H - 0.25, H - 0.05, paint(r.far % 2 ? '#ffe9b8' : '#e2f2ff')) }))
    over.position.set(r.x, 0, r.z)
    over.traverse((o) => void (o.castShadow = false)) // the light in here comes through it
    s.root.add(over)
    for (const f of FURNITURE[r.kind]) {
      s.put(thing(f.draw), r.x + f.x, r.z + f.z)
      s.wall(r.x + f.x, r.z + f.z, f.w, f.d, f.high)
    }
  }
  // each wall in the color of the room it is looked at from: two thin ones, back to back
  for (const w of ship.walls) {
    s.wall(w.x, w.z, w.w, w.d, H)
    const flat = w.w > w.d
    for (const k of [-1, 1]) {
      const [x, z] = flat ? [w.x, w.z + (k * THICK) / 4] : [w.x + (k * THICK) / 4, w.z]
      const r = ship.rooms.find((o) => Math.abs((flat ? w.x : w.x + k * 3) - o.x) < SIZE / 2 && Math.abs((flat ? w.z + k * 3 : w.z) - o.z) < SIZE / 2)
      if (!r) continue
      const look = LOOK[r.kind]
      const long = flat ? w.w : w.d
      s.put(thing((q) => { q.prism(rect(-long / 2, -THICK / 4, long, THICK / 2), 0, 4.4, paint(look.low)); q.prism(rect(-long / 2, -THICK / 4, long, THICK / 2), 4.4, H, paint(look.high)); q.prism(rect(-long / 2, (flat ? k : -k) * THICK / 4 - 0.12, long, 0.24), 4.3, 4.7, GOLD) }), x, z, flat ? 0 : -Math.PI / 2)
      // where there is nothing behind it, one can look out
      const outside = !ship.rooms.some((o) => Math.abs((flat ? w.x : w.x - k * 3) - o.x) < SIZE / 2 && Math.abs((flat ? w.z - k * 3 : w.z) - o.z) < SIZE / 2)
      if (!outside || long < 20 || r.kind === 'bridge') continue
      const front = flat ? k : -k
      s.put(thing((q) => {
        for (const n of r.kind === 'lock' ? [-10, 10] : [-9, 0, 9]) {
          q.add(new T.TorusGeometry(1.6, 0.28, 8, 24).translate(n, 7.9, front * 0.35), GOLD, 60)
          q.add(new T.CylinderGeometry(1.55, 1.55, 0.1, 24).rotateX(Math.PI / 2).translate(n, 7.9, front * 0.28), paint('#12142a'), 40)
          for (let i = 0; i < 6; i++) q.add(new T.OctahedronGeometry(0.05 + (i % 3) * 0.025).translate(n + Math.sin(i * 2.4 + n) * 1.1, 7.9 + Math.cos(i * 3.7 + n) * 1.1, front * 0.35), WHITE, 90)
        }
      }), x, z, flat ? 0 : -Math.PI / 2)
    }
  }
  for (const d of ship.doors) {
    s.put(thing((q) => { for (const k of [-1, 1]) q.prism(rect(k * 4 - 0.4, -0.9, 0.8, 1.8), 0, 9.4, GOLD); q.prism(rect(-4.4, -0.9, 8.8, 1.8), 9, H, GOLD) }), d.x, d.z, d.along ? Math.PI / 2 : 0)
    s.wall(d.x, d.z, 8.8, 1.8, H, d.along ? 90 : 0, 9)
    // over each door, the name of what is behind it
    for (const k of [0, 1]) {
      const [here, there] = [ship.rooms[d.of[k]], ship.rooms[d.of[1 - k]]]
      const b = board(LOOK[there.kind].name, 1.1, '#fff6d8', '#1f4f5c')
      const [u, v] = [Math.sign(here.x - d.x), Math.sign(here.z - d.z)]
      b.position.set(d.x + u, 10.4, d.z + v)
      b.rotation.y = Math.atan2(u, v)
      s.root.add(b)
    }
  }
  s.lamp(purser.x, 9, purser.z, '#ffd9a0', 26, 0.7)
  s.lamp(bridge.x, 9, bridge.z, '#a8e0ff', 26, 0.8)
  s.lamp(cabin.x, 9, cabin.z, '#ffc9a0', 24, 0.6)

  // ---------- the way in ----------
  const back = ENTRY[1] + SIZE / 2
  s.put(thing((q) => { for (const k of [-1, 1]) q.prism(rect(k * 5 - 0.5, -0.8, 1, 1.4), 0, 9.6, GOLD); q.prism(rect(-5.5, -0.8, 11, 1.4), 9.2, 10.2, GOLD); q.prism(rect(-4.5, -0.2, 9, 0.4), 0, 9.2, STEEL); for (const k of [-1, 1]) q.add(new T.CylinderGeometry(0.9, 0.9, 0.3, 14).rotateX(Math.PI / 2).translate(k * 2.2, 6, -0.3), INK, 40) }), 0, back - 0.7)
  s.act(0, back - 3, 7, 'E: back to the Layover', leave)

  // ---------- the purser's desk ----------
  const drawer: Point = [purser.x - 9, purser.z - 6.5]
  s.act(...drawer, 6, () => (wants(story(), 'purser') ? 'E: open the drawer' : 'The purser’s desk'), () => {
    if (!wants(story(), 'purser')) return say(story().kit.includes('blaster') ? 'The drawer is empty. It still smells of Tilda’s soup' : 'It is locked, and it is none of your business yet')
    sound.tock(1)
    did('purser')
    s.later(1.2, () => { sound.beep(true); say('Somewhere further in, five small motors wake up') })
  })

  // ---------- the badge ----------
  let guest = false
  const badge = s.put(thing((q) => { q.prism(rect(-0.7, -0.08, 1.4, 0.16), 0, 1.9, GOLD); q.prism(rect(-0.5, -0.12, 1, 0.24), 0.9, 1.6, WHITE); q.line([-0.3, 0.6, 0.14], [0.3, 0.6, 0.14]); q.add(new T.TorusGeometry(0.4, 0.05, 6, 12).translate(0, 2.2, 0), RED, 60) }), cabin.x - 13, cabin.z + 8, Math.PI / 2, 0, 4.4)
  const pin_ = { x: cabin.x - 12, z: cabin.z + 8, r: 6, hint: 'E: take the badge. It says GUEST', do: () => {
    guest = true
    pin_.r = 0
    badge.visible = false
    sound.chime(false)
    did('badge')
    say('You put it on. It says GUEST, and it is a little crooked. So are you')
  } }
  s.acts.push(pin_)

  // ---------- the bridge ----------
  const from = ship.rooms[bridge.from!]
  const [u, v] = [Math.sign(bridge.x - from.x), Math.sign(bridge.z - from.z)]
  const face = Math.atan2(-u, -v)
  /** Whoever has been through it can ring the bell once more, and the trip begins all over. */
  let again = false
  const over = (): boolean => !again && (past(story(), 'weekend') || wants(story(), 'logbook'))
  s.put(thing((q) => {
    q.prism(rect(-9, -1.6, 18, 3.2), 0, 3, paint('#35566e')); q.prism(rect(-9.2, -1.8, 18.4, 3.6), 3, 3.4, STEEL)
    for (let i = 0; i < 18; i++) q.add(new T.CylinderGeometry(0.2, 0.2, 0.16, 8).translate(-8 + (i % 9) * 2, 3.5, i < 9 ? -0.4 : 0.6), paint(['#ff4a36', '#ffcf4a', '#7dff62', '#7cc8ff'][(i * 3) % 4]), 40)
    q.add(new T.TorusGeometry(1.5, 0.18, 8, 20).rotateX(-0.5).translate(0, 4.6, 1.2), WOOD, 60)
    for (let i = 0; i < 3; i++) bar(q, [0, 4.6, 1.2], [Math.cos(i * 2.09) * 1.5, 4.6 + Math.sin(i * 2.09) * 1.3, 1.2 + Math.sin(i * 2.09) * -0.7], 0.14, WOOD)
  }), bridge.x + u * 12, bridge.z + v * 12, face)
  s.wall(bridge.x + u * 12, bridge.z + v * 12, 18.4, 3.6, 3.4, u ? 90 : 0)
  const screens = ['DAYS UNTIL THE EDGE: 1', 'THANK YOU FOR FLYING WITH US'].map((t) => {
    const b = board(t, 1.5, '#8dfc5a', '#12241c')
    b.position.set(bridge.x + u * (SIZE / 2 - 0.9), 10.9, bridge.z + v * (SIZE / 2 - 0.9))
    b.rotation.y = face
    s.root.add(b)
    return b
  })
  s.turns.push(() => screens.forEach((b, i) => (b.visible = over() === !!i)))
  // the windscreen, and the same stars in it as when it left
  s.put(thing((q) => {
    q.prism(rect(-12, -0.15, 24, 0.3), 5, 10, paint('#12142a'))
    for (let i = 0; i < 46; i++) q.add(new T.OctahedronGeometry(0.05 + (i % 4) * 0.025).translate(-11.6 + ((i * 7.31) % 23.2), 5.3 + ((i * 3.77) % 4.4), 0.2), i % 9 ? WHITE : GOLD, 90)
    q.prism(rect(-12.4, -0.2, 24.8, 0.8), 4.7, 5.1, STEEL)
    q.prism(rect(-12.4, -0.2, 24.8, 0.8), 9.9, 10.2, STEEL)
    for (const x of [-12.2, -4.1, 4.1, 12.2]) q.prism(rect(x - 0.25, -0.2, 0.5, 0.8), 4.7, 10.2, STEEL)
  }), bridge.x + u * (SIZE / 2 - 0.75), bridge.z + v * (SIZE / 2 - 0.75), face)
  // the bell stands to the side of it, where the captain could reach it
  const [bx, bz] = [bridge.x + u * 7 + v * 8, bridge.z + v * 7 + u * 8]
  s.put(thing((q) => { bar(q, [-1.4, 0, 0], [-1.4, 7, 0], 0.3, WOOD); bar(q, [1.4, 0, 0], [1.4, 7, 0], 0.3, WOOD); bar(q, [-1.7, 7, 0], [1.7, 7, 0], 0.4, WOOD) }), bx, bz, face)
  const bell = s.put(thing((q) => { q.add(new T.LatheGeometry([[0, 0], [0.4, -0.1], [0.6, -0.7], [0.75, -1.3], [1.05, -1.7], [1, -1.8]].map(([x, y]) => new T.Vector2(x, y)), 18), GOLD, 40); bar(q, [0, -1.4, 0], [0, -2.6, 0], 0.09, CREAM); q.add(new T.SphereGeometry(0.16, 8, 6).translate(0, -2.7, 0), RED, 60) }), bx, bz, face, 0, 6.8)
  // a small lamp over the chart, and what hangs on it until somebody takes it along
  const [lx, lz] = [bridge.x + u * 12 - v * 6.5, bridge.z + v * 12 - u * 6.5]
  s.put(thing((q) => { bar(q, [0, 3.4, 0], [0, 6.2, 0], 0.16, STEEL); bar(q, [0, 6.2, 0], [0, 6.4, 1.3], 0.14, STEEL); q.add(new T.ConeGeometry(0.7, 0.7, 14, 1, true).translate(0, 6.2, 1.4), GOLD, 40) }), lx, lz, face)
  const spoon = s.put(thing((q) => { bar(q, [0.72, 6, 1.4], [0.72, 5.5, 1.4], 0.03, INK); bar(q, [0.72, 5.5, 1.4], [0.8, 4.9, 1.4], 0.08, WHITE); bar(q, [0.8, 4.9, 1.4], [0.66, 4.4, 1.4], 0.08, WHITE); q.add(new T.SphereGeometry(0.2, 12, 8).scale(1, 1.4, 0.45).translate(0.64, 4.2, 1.4), WHITE, 40); q.prism(rect(0.86, 1.36, 0.42, 0.04), 5, 5.3, CREAM) }), lx, lz, face)
  s.turns.push(() => (spoon.visible = !past(story(), 'weekend') && !wants(story(), 'logbook')))
  let swing = 0
  s.turns.push((dt, t) => { swing *= Math.exp(-0.8 * dt); bell.rotation.x = Math.sin(t * 7) * swing })
  s.act(bx, bz, 6.5, () => (wants(story(), 'bell') || again ? 'E: ring it. The trip is over' : over() ? 'E: ring it, and set out once more' : 'E: ring the bell'), () => {
    swing = 0.7
    ;[0, 0.7].forEach((t) => s.later(t, () => sound.clang(14)))
    if (over()) {
      again = true
      guest = false
      pin_.r = 6
      badge.visible = true
      for (const c of all) {
        ;[c.mood, c.given, c.left] = ['rounds', false, TOUGH]
        looks[c.id].root.visible = true
        looks[c.id].root.scale.setScalar(1)
      }
      return say('“Dear guests, we are setting out.” All over the ship, brushes begin to turn')
    }
    if (again) {
      again = false
      return s.later(1.6, () => say('“Dear guests, we have arrived.” Again. Nobody claps, but one of them wanted to'))
    }
    if (!wants(story(), 'bell')) return say('Two of them look around, and go on cleaning. There are too many of them left who are sure that they are right')
    did('bell')
    for (const c of all) if (c.mood !== 'gone') c.mood = 'off'
    s.later(1.6, () => say('“Dear guests, we have arrived.” Nobody says where. You take the logbook along'))
  })

  // ---------- the cleaners ----------
  const all = cleaners(ship)
  if (process.env.NODE_ENV !== 'production') Object.assign(window, { cleaners_: () => all })
  const looks = all.map(() => machine())
  const hands = all.map((c, i) => {
    const act = { x: c.x, z: c.z, r: 0, hint: 'E: take the towel', do: () => {
      act.r = 0
      c.given = true
      looks[i].cloth.visible = false
      sound.chime(false)
      did('calm')
      say(TOWELS[i % TOWELS.length])
    } }
    s.acts.push(act)
    return act
  })
  looks.forEach((l) => s.root.add(l.root))
  /** How hard each of them has just been hit, which one sees for a moment. */
  const jolt = all.map(() => 0)
  let wrecks: ReturnType<typeof apart>[] = []
  let slept = -9
  let time = 0
  let [washed, rest, dry] = [0, 0, 0]
  s.turns.push((dt, t) => {
    time = t
    const me = eyes()
    const spot: Point = [me.x, me.z]
    if ((rest -= dt) < 0 && washed) { washed--; rest = 15 }
    const calm = over()
    const armed = story().kit.includes('blaster')
    all.forEach((c, i) => {
      if (c.mood === 'gone') return
      if (calm) c.mood = 'off'
      else if (guest && armed) c.mood = 'guest'
      else if (c.mood === 'asleep' && armed) c.mood = 'rounds'
      const said = me.afoot ? work(ship, c, spot, dt, s.roll, (x, z) => s.push(x, z, 0, 1.5)) : null
      if (said === 'seen') { sound.beep(false); say(pick(['“Dirt,” it says, and lowers its brushes', '“Please hold still, dirt”', '“There is a stain. The stain is walking”'])) }
      // two of them at once count as one: nobody is washed three times in a second
      if (said === 'spray' && t > dry) {
        dry = t + 2.2
        washed++
        rest = 15
        sound.splash()
        if (washed >= CLEAN) {
          washed = 0
          sound.thump(12)
          to(0, ENTRY[1] + 4, 0)
          for (const o of all) if (o.mood === 'dirt') o.mood = 'rounds'
          say('Washed, dried and folded. They have put you out by the door')
        } else say(washed === 1 ? 'Soap, all over. You are one third clean' : 'Two thirds clean. After that they fold')
      }
      if (c.mood === 'guest') {
        const near = Math.hypot(me.x - c.x, me.z - c.z) < 30 && clear(ship, [c.x, c.z], spot)
        if (near) { const a = Math.atan2(-(me.x - c.x), -(me.z - c.z)); c.yaw += Math.atan2(Math.sin(a - c.yaw), Math.cos(a - c.yaw)) * (1 - Math.exp(-5 * dt)) }
        looks[i].cloth.visible = !c.given
        Object.assign(hands[i], { x: c.x, z: c.z, r: c.given ? 0 : 7 })
      } else hands[i].r = 0
      const o = looks[i].root
      looks[i].look(c.mood)
      const up = c.mood === 'asleep' || c.mood === 'off' ? -0.35 : Math.abs(Math.sin(t * (c.mood === 'dirt' ? 11 : 4) + i)) * 0.12
      o.position.set(c.x, up, c.z)
      jolt[i] *= Math.exp(-7 * dt)
      o.rotation.set(jolt[i] * 0.45, c.yaw, (c.mood === 'dirt' ? Math.sin(t * 17) * 0.04 : 0) + jolt[i] * Math.sin(t * 50) * 0.12, 'YXZ')
    })
    wrecks = wrecks.filter((w) => w(dt, (x, z) => s.push(x, z, 0, 0.5)))
  })
  s.shots.push((p, d, most) => {
    const m = meets(all, p, d, most)
    if (!m) return null
    const { c, eye, far } = m
    return { far, hit: () => {
      if (c.mood === 'off') { if (time - slept > 4) { slept = time; say('Let it sleep. It has worked for 317 years') } return 'body' }
      jolt[c.id] = 1
      if (!hurt(c, eye)) return eye ? 'weak' : 'body'
      hands[c.id].r = 0
      looks[c.id].root.visible = false
      wrecks.push(apart(s.root, [c.x, 0, c.z], d, remains()))
      s.later(0.05, () => sound.clang(9))
      did('calm')
      say(AWAY[c.id % AWAY.length])
      return 'weak'
    } }
  })
}
