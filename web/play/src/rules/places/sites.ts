/**
 * The plans of the places that one goes into on the hunt: rooms, doors and floors, in the frame of their landmark, in feet, with x to the
 * right and z to the front. What stands there and what one does is in stops.ts, what it looks like in scene/earth/famous/.
 */
import { landmark } from '../earth/landmarks'
import type { Point } from '../home/plan'
import { daysAt, onGlobe, wayTo } from '../space/planets'
import type { Bare } from '../play/walk'

// ---------- Mount Rushmore ----------
/** The gap past the last head, from x0 to x1, and the canyon that it leads into, from z0 to z1. */
export const CANYON = { x0: 244, x1: 264, z0: -92, z1: -58, end: 36 }
/** The doorway in the far wall of the canyon, behind the last head, and how far in it goes. */
export const HALL = { x: 92, z: -92, half: 7, high: 18, long: 70 }
/** What is at the end of it: a round room. */
export const VAULT = { x: 92, z: -212, r: 50, high: 64 }

// ---------- rooms ----------
/** A way through a wall: which side of the room, from where to where along it, and how high. */
export type Gap = { edge: number; from: number; to: number; top: number }
/** A room of any shape. Its outline goes around from the back left to the back right, and on. */
export type Room = { id: string; outline: Point[]; y: number; high: number; gaps: Gap[]; /** How thick its walls are, away from it. */ thick: number; /** How high one can rise in it, if there is more over its walls than a flat ceiling. */ over?: number }
const SIDES = { n: 0, e: 1, s: 2, w: 3 }
/** A square one. Its gaps are said as they lie on the plan: which side, from where to where, how high. */
export function room(id: string, [x0, x1]: Point, [z0, z1]: Point, y: number, high: number, gaps: [side: keyof typeof SIDES, a: number, b: number, top: number][] = [], thick = 2): Room {
  return { id, y, high, thick, outline: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], gaps: gaps.map(([side, a, b, top]) => {
    const [from, to] = side === 'n' ? [a - x0, b - x0] : side === 'e' ? [a - z0, b - z0] : side === 's' ? [x1 - b, x1 - a] : [z1 - b, z1 - a]
    return { edge: SIDES[side], from, to, top }
  }) }
}
/** Each side of a room: where it begins, which way it goes, which way is out, how long it is, and its gaps. */
export const sides = (r: Room) => r.outline.map((a, i) => {
  const b = r.outline[(i + 1) % r.outline.length]
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  return { a, u, v, out: [v, -u] as Point, long, gaps: r.gaps.filter((g) => g.edge === i).sort((p, q) => p.from - q.from) }
})
/** What one bumps into in a room, and what one stands on. */
export function walls(r: Room): Bare[] {
  const all: Bare[] = []
  for (const { a, u, v, out, long, gaps } of sides(r)) {
    const piece = (from: number, to: number, low: number, high: number) => {
      if (to - from < 0.02) return
      const at = (l: number, d: number): Point => [a[0] + u * l + out[0] * d, a[1] + v * l + out[1] * d]
      all.push({ kind: 'wall', outline: [at(from, 0), at(to, 0), at(to, r.thick), at(from, r.thick)], low, high })
    }
    let last = 0
    for (const g of gaps) {
      piece(last, g.from, r.y - 1, r.y + r.high)
      if (g.top < r.high) piece(g.from, g.to, r.y + g.top, r.y + r.high)
      last = g.to
    }
    piece(last, long, r.y - 1, r.y + r.high)
  }
  all.push({ kind: 'wall', outline: r.outline, low: r.y - 1.4, high: r.y })
  // and over one's head, for whoever has something on their back that flies
  const over = r.y + (r.over ?? r.high)
  all.push({ kind: 'wall', outline: r.outline, low: over, high: over + 0.6 })
  return all
}
/** Where a way through leads from one room into another that doesn't touch it: what is between them has to be lined, or one sees what the building is made of. loose: ways that lead into no room at all. */
export function joints(rooms: Room[]) {
  const all: { x: Point; z: Point; y: number; top: number; of: [string, string]; same: boolean }[] = []
  const loose: string[] = []
  const ways = rooms.flatMap((r) => sides(r).flatMap((s, edge) => s.gaps.map((g) => ({ r, s, g, edge, ends: [g.from, g.to].map((l): Point => [s.a[0] + s.u * l, s.a[1] + s.v * l]) }))))
  const near = (a: (typeof ways)[number], b: (typeof ways)[number]) => {
    if (a.r === b.r || Math.abs(a.r.y - b.r.y) > 0.5 || a.s.out[0] * b.s.out[0] + a.s.out[1] * b.s.out[1] > -0.99) return null
    const [dx, dz] = [b.ends[1][0] - a.ends[0][0], b.ends[1][1] - a.ends[0][1]]
    const [apart, aside] = [dx * a.s.out[0] + dz * a.s.out[1], Math.abs(dx * a.s.u + dz * a.s.v)]
    return apart > -0.1 && apart < 5 && aside < 3 ? { apart, aside } : null
  }
  ways.forEach((a, i) => {
    const b = ways.find((o) => near(a, o))
    if (!b) return void loose.push(`${a.r.id} ${a.edge}`)
    const { apart, aside } = near(a, b)!
    if (apart < 0.05 || ways.indexOf(b) < i) return
    const [xs, zs] = [0, 1].map((k) => [...a.ends, ...b.ends].map((p) => p[k]))
    all.push({ x: [Math.min(...xs), Math.max(...xs)], z: [Math.min(...zs), Math.max(...zs)], y: a.r.y, top: Math.min(a.g.top, b.g.top), of: [a.r.id, b.r.id], same: aside < 0.05 && Math.abs(a.g.top - b.g.top) < 0.05 && Math.abs(a.g.to - a.g.from - b.g.to + b.g.from) < 0.05 })
  })
  return { all, loose }
}

// ---------- the National Archives ----------
/** How high the floor of the round room is over the street: thirty-nine steps. */
export const UP = 22
const LOW = 0.5
/** The round room: a half circle at the back, where the case stands, and square to the front. */
export const ROTUNDA: Room = {
  id: 'rotunda', y: UP, high: 75, thick: 3,
  outline: [...Array.from({ length: 17 }, (_, i): Point => { const a = Math.PI * (1 + i / 16); return [Math.cos(a) * 38, 22 + Math.sin(a) * 38] }), [38, 66], [-38, 66]],
  gaps: [{ edge: 16, from: 18, to: 26, top: 12 }, { edge: 17, from: 27, to: 49, top: 32 }],
}
/** Where the case stands upstairs, and right under that where it comes out. */
export const CASE: Point = [0, -7]
export const ARCHIVES: Room[] = [
  ROTUNDA,
  room('vestibule', [-11, 11], [66, 100], UP, 34, [['n', -11, 11, 32], ['s', -9, 9, 30]]),
  room('arch', [38, 46], [40, 48], UP, 12, [['w', 40, 48, 12], ['e', 40, 48, 12]], 1),
  room('gala', [46, 104], [22, 66], UP, 20, [['w', 40, 48, 12], ['n', 60, 66, 8.4]]),
  room('servicedoor', [60, 66], [18, 22], UP, 8.4, [['n', 60, 66, 8.4], ['s', 60, 66, 8.4]], 1),
  room('service', [46, 104], [8, 18], UP, 10, [['s', 60, 66, 8.4], ['n', 94, 102, 8.6]]),
  room('cabin above', [93, 103], [-3, 7], UP, 9, [['s', 94, 102, 8.6]], 1),
  room('cabin below', [93, 103], [-3, 7], LOW, 9, [['s', 94, 102, 8.6]], 1),
  room('corridor', [-112, 104], [8, 18], LOW, 11, [['n', 94, 102, 8.6], ['n', -4, 4, 8.6], ['s', 60, 66, 8.4], ['s', -104, -97, 8.4]]),
  room('labdoor', [-4, 4], [4, 8], LOW, 8.6, [['n', -4, 4, 8.6], ['s', -4, 4, 8.6]], 1),
  room('lab', [-30, 30], [-34, 4], LOW, 16, [['s', -4, 4, 8.6]]),
  room('kitchendoor', [60, 66], [18, 22], LOW, 8.4, [['n', 60, 66, 8.4], ['s', 60, 66, 8.4]], 1),
  room('kitchen', [44, 86], [22, 58], LOW, 11, [['n', 60, 66, 8.4]]),
  room('shopdoor', [-104, -97], [18, 34], LOW, 8.4, [['n', -104, -97, 8.4], ['s', -104, -97, 8.4]], 1),
  room('shop', [-146, -92], [34, 94], LOW, 13, [['n', -104, -97, 8.4], ['s', -124, -115, 9]]),
  room('way out', [-124, -115], [94, 106], LOW, 9, [['n', -124, -115, 9], ['s', -124, -115, 9]], 1),
]
/** The lift: two cabins that look the same, so that only the floor has to change. */
export const LIFT = { x: 98, z: 2, half: 4.6, up: UP - LOW }

// ---------- the red castle on the Mall ----------
/** How deep the Office lies under it. */
export const DEEP = -16.5
/** What hangs in the great hall, each under a sheet of its own. Only one of them hides something: the lift. */
export const SHEETS = [
  { id: 'step', board: 'MIND THE STEP', x: -52, z: -27 }, { id: 'touch', board: 'DO NOT TOUCH', x: -52, z: 9 }, { id: 'large', board: 'LARGE', x: -22, z: -27 },
  { id: 'larger', board: 'LARGER', x: 14, z: -27 }, { id: 'back', board: 'BACK SOON', x: 30, z: 9 }, { id: 'paint', board: 'WET PAINT', x: 58, z: -9 },
] as const
/** Where the old gate stands, and the desk in the corner. */
export const GATE = { x: -93, z: -9, r: 5.2 }
export const TILDAS: Point = [-74, 9]
export const CASTLE: Room[] = [
  room('entry', [-12, 1], [17, 53], LOW, 16, [['n', -10, -1, 12], ['s', -10, -1, 12]], 1),
  room('hall', [-66, 60], [-34, 16], LOW, 26, [['s', -10, -1, 12], ['e', -13, -5, 8.6]]),
  room('cabin above', [61, 71], [-14, -4], LOW, 9, [['w', -13, -5, 8.6]], 1),
  room('cabin below', [61, 71], [-14, -4], DEEP, 9, [['w', -13, -5, 8.6]], 1),
  room('corridor', [0, 60], [-14, -4], DEEP, 10, [['e', -13, -5, 8.6], ['w', -13, -5, 8.4], ['s', 9, 15, 7.6]], 1),
  room('closet', [7, 17], [-3, 8], DEEP, 9, [['n', 9, 15, 7.6]], 1),
  room('floor', [-62, -1], [-34, 16], DEEP, 12, [['e', -13, -5, 8.4], ['w', -13, -5, 8.4]], 1),
  room('cellar', [-104, -63], [-34, 16], DEEP, 14, [['e', -13, -5, 8.4]], 1),
]
/** The same lift again: one that looks the same on both floors. */
export const CAGE = { x: 66, z: -9, half: 4.6, up: LOW - DEEP }
/** Where there is no lawn under the castle, as there are rooms. */
export const CELLARS: Point[] = [[-105.4, -35.6], [72, -35.6], [72, 17.4], [-105.4, 17.4]]

// ---------- Rushmore, inside ----------
const ring = (x: number, z: number, r: number, n: number, first = 0): Point[] => Array.from({ length: n }, (_, i): Point => { const a = ((i + first) / n) * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r] })
const SPANS = 28
export const RECORDS: Room[] = [
  room('tunnel', [HALL.x - HALL.half, HALL.x + HALL.half], [HALL.z - HALL.long, HALL.z - 4], LOW, HALL.high, [['s', HALL.x - HALL.half, HALL.x + HALL.half, HALL.high], ['n', HALL.x - HALL.half, HALL.x + HALL.half, HALL.high]]),
  // its first side is the one that looks to the front, with the way in
  { id: 'vault', y: LOW, high: VAULT.high, thick: 3, outline: ring(VAULT.x, VAULT.z, VAULT.r, SPANS, SPANS / 4 - 0.5), gaps: [{ edge: 0, from: 0, to: 2 * VAULT.r * Math.sin(Math.PI / SPANS), top: HALL.high }] },
]

/** The fires along the hall, two and two, from the front to the end. */
export const TORCHES: [Corner3, Corner3][] = Array.from({ length: 6 }, (_, i) => { const z = HALL.z - 1 - (i * HALL.long) / 6; return [-1, 1].map((e): Corner3 => [HALL.x + e * (HALL.half - 2), LOW + 8.4, z]) as [Corner3, Corner3] })
type Corner3 = [number, number, number]
/** Where one hands something in, in the round room. */
export const SECTIONS = ([['originals', 'ORIGINALS', -64], ['departures', 'DEPARTURES', -24], ['copies', 'COPIES', 24], ['love', 'LOVE LETTERS', 64]] as const).map(([id, board, a]) => ({ id, board, x: VAULT.x + Math.sin((a * Math.PI) / 180) * 38, z: VAULT.z - Math.cos((a * Math.PI) / 180) * 38, turn: a }))

// ---------- the Library of Congress ----------
/** The reading room: eight sides, a hundred feet across, as it is. One comes in at the front, on the ground. */
export const READING = { r: 50, high: 118 }
/** How far from the middle the round desk goes. */
export const DESK = 9
const WIDE = 2 * READING.r * Math.tan(Math.PI / 8)
export const LIBRARY: Room[] = [
  { id: 'reading', y: LOW, high: 60, over: READING.high, thick: 3, outline: ring(0, 0, READING.r / Math.cos(Math.PI / 8), 8, 1.5), gaps: [{ edge: 0, from: WIDE / 2 - 6.7, to: WIDE / 2 + 6.7, top: 15 }] },
  room('hallway', [-6.7, 6.7], [50, 150], LOW, 15, [['n', -6.7, 6.7, 15], ['s', -6.7, 6.7, 15]]),
]

// ---------- Independence Hall ----------
/** The tower stands behind the hall. Its shadow ends in a point, and hold: how high the ball is that sits on it a little further down. */
export const TOWER = { x: 0, z: -38, high: 168, ball: 157 }
/** The hours that one can turn the clock in the yard to. */
export const HOURS = [10, 11, 12, 13, 14] as const
export type Hour = (typeof HOURS)[number]
/** A day in autumn, when shadows are long at noon. The clocks there are five hours behind Greenwich. */
export const thatDay = (hour: number) => Date.UTC(2025, 10, 10, hour + 5)
/** Where the shadow of something falls that stands at a spot, so high, as the plan of a landmark has it. The light is a little higher than the sun: see scene/light/daylight.ts. */
export function shadowOf(id: 'independence', [x, z]: Point, high: number, ms: number): Point {
  const { lat, lon, turn } = landmark(id)
  const [way, up] = [wayTo('sun', daysAt(ms), lat, lon), onGlobe(lat, lon)]
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const pole = onGlobe(90, 0)
  const north = pole.map((n, i) => n - up[i] * dot(pole, up))
  const east = pole.map((_, i) => { const [j, k] = [(i + 1) % 3, (i + 2) % 3]; return pole[j] * up[k] - pole[k] * up[j] })
  const [n, e] = [dot(way, north) / Math.hypot(...north), dot(way, east) / Math.hypot(...east)]
  const over = 15 + (Math.asin(dot(way, up)) * 180 * 0.84) / Math.PI
  const long = high / Math.tan((over * Math.PI) / 180)
  const [u, v] = [(-e / Math.hypot(n, e)) * long, (n / Math.hypot(n, e)) * long]
  // to the east and to the south, and from there into its own frame
  const t = (turn * Math.PI) / 180
  return [x + u * Math.cos(t) + v * Math.sin(t), z - u * Math.sin(t) + v * Math.cos(t)]
}
/** A plate in the ground for each hour, where the ball of the tower throws its shadow. */
export const BRICKS = Object.fromEntries(HOURS.map((h) => [h, shadowOf('independence', [TOWER.x, TOWER.z], TOWER.ball, thatDay(h))])) as Record<Hour, Point>
/** The one that something is under: a stroke of the clock for every colony. */
export const THIRTEEN: Hour = 13
