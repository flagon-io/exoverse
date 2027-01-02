/**
 * The lab, as data: what stands in it, in the format of homes, and the shell around it. One seed for everybody, and what somebody changed in the Editor
 * comes on top of it as a layout. What it is and why is in docs/lab.md. game/lab/under.ts draws it.
 *
 * All in feet. The middle of the hall is the middle of the plan, x goes right and z to the gate, as in every home. An angle around the hall counts from
 * the gate, in degrees, to the right.
 */
import { turned } from '../home/house'
import { type Item, original, outlineOf, overlap } from '../home/layout'
import type { Plan, Point } from '../home/plan'
import { open as begun, past, stepOf, type Story, UNDER } from '../story/story'

/** The hall: from its middle to its wall, how high the wall goes up before the dome begins, and how high the dome is over that. */
export const HALL = { r: 40, wall: 23, dome: 27 } as const
/** The round landing under the gate. Its steps go all the way around it. */
export const STAGE = { x: 0, z: 33, r: 9, y: 4.9, steps: 7, tread: 1.15 } as const
/** The gallery, as high and as wide as it is, and the two stairs that go up to it along the wall, from the landing. Angles to either side. */
export const GALLERY = { y: 16, r: 34, from: 58, to: 154 } as const
export const STAIR = { from: 13, solid: 40 } as const
/** The closet under each stair: past the last step of the landing, so that its doors have room to open, and as far as the stair is solid. */
export const CLOSET = { from: 31.2, to: 39 } as const
/** Where the hall goes on for the big machine. */
export const NICHE = { half: 17, to: -51 } as const
const EDGE = 0.6

const rad = (d: number) => (d * Math.PI) / 180
/** A spot, so many degrees around from the gate and so far from the middle. */
export const polar = (deg: number, r: number): Point => [Math.sin(rad(deg)) * r, Math.cos(rad(deg)) * r]
/** What stands there and looks to the middle is turned by this. */
export const inward = (deg: number) => (((180 - deg) % 360) + 360) % 360

// ---------- the rooms ----------
export type RoomId = 'dock' | 'greenhouse' | 'mother' | 'range'
/** at: the angle of its door. half: how wide it is to either side, and long: how far it goes. */
export type Room = { id: RoomId; name: string; at: number; half: number; long: number; high: number; /** What it says over the door. */ sign: string }
export const DOOR = { half: 3.6, high: 9.6, from: 36, to: 43 } as const
export const ROOMS: Room[] = [
  { id: 'dock', name: 'The dock', sign: 'DOCK', at: 128, half: 12, long: 26, high: 17 },
  { id: 'greenhouse', name: 'The greenhouse', sign: 'GREENHOUSE', at: -128, half: 9, long: 18, high: 13 },
  { id: 'mother', name: 'Mother’s room', sign: 'QUIET, PLEASE', at: -55, half: 6.5, long: 12, high: 11 },
  { id: 'range', name: 'The range', sign: 'RANGE', at: 49.5, half: 7, long: 44, high: 13 },
]
/** The door for somebody who has needed a seat that isn't there any more. There is no room behind it to walk around in: it goes to Rome, in the year 80 (rules/places/eighty.ts). */
export const SEAT = { id: 'seat', name: 'The door with LII over it', sign: 'LII', at: 64.5 } as const
export type DoorId = RoomId | typeof SEAT.id
export const roomOf = (id: RoomId) => ROOMS.find((r) => r.id === id)!
export const doorOf = (id: DoorId): Pick<Room, 'at'> => (id === SEAT.id ? SEAT : roomOf(id))
const asked = (s: Story, id: string) => past(s, id) || begun(s).some((q) => q.id === id)
/** Whether there is a door by now: it comes with whatever one needs it for. */
export const hasDoor = (s: Story, id: RoomId): boolean => asked(s, { dock: 'ship', greenhouse: 'garden', mother: 'mother', range: 'layover' }[id]) || (id === 'mother' && s.mother.here)
/** That one is there for as long as somebody still has something to do behind it, or to shake hands on. Then there is a wall again. */
export const hasSeat = (s: Story): boolean => begun(s).some((q) => q.id === 'opening' || q.id === 'mess')
/** What the story asks for behind it. */
export const BEHIND = ['eighty:in', 'eighty:seat', 'eighty:sail', 'eighty:follow', 'eighty:out', 'mess:no', 'mess:both'] as const
/** A spot in a room: u to the right of whoever comes out of it, v into it from its door. */
export const within = (r: Pick<Room, 'at'>, u: number, v: number): Point => turned(...polar(r.at, HALL.r), inward(r.at), [u, -v])
const slab = (r: Pick<Room, 'at'>, half: number, from: number, to: number): Point[] => ([[-half, from], [half, from], [half, to], [-half, to]] as Point[]).map(([u, v]) => within(r, u, v))
export const roomOutline = (r: Room) => slab(r, r.half, 1.2, r.long)
export const doorOutline = (r: Pick<Room, 'at'>) => slab(r, DOOR.half, DOOR.from - HALL.r - 3, DOOR.to - HALL.r)

// ---------- what stands in it ----------
const things: Plan['floors']['main']['things'] = [
  ['labgate', 0, 37.4, 11.4, 3.4, 180, STAGE.y, 11.6, 'fixture'],
  ['labbench', 0, 1, 13, 8.4, 0, 0, 9.8, 'fixture'],
  ['labdrawers', -35.9, 0, 24, 3, 270, 0, 12.4, 'fixture'],
  ['labfinds', 36, 0, 24, 2.8, 90, 0, 12.4, 'fixture'],
  ['labmachine', 0, -42.5, 31, 14, 0, 0, 23, 'fixture'],
  ['labjar', ...within(roomOf('mother'), 0, 9.6), 6, 2.4, inward(-55), 0, 8.4, 'fixture'],
  ['labtank', -17.5, -19.5, 6.4, 6.4, 318, 0, 12, 'fixture'],
  // what feeds the ring: at the wall next to the niche, with one pipe around the corner
  ['labtubes', ...polar(145.4, 35.9), 12, 5.2, inward(145.4), 0, 13.6, 'fixture'],
  ['labscreens', 22.4, -6.4, 13, 4.4, inward(106), 0, 9.6, 'fixture'],
  // where somebody sits, and has sat
  ['rug', 22, 9.6, 13, 10, 0, 0, 0.08, 'today'],
  ['sofa', 22, 13.4, 7.4, 3.2, 180, 0, 2.8, 'today'],
  ['armchair', 27.2, 8.4, 3.2, 3.2, 100, 0, 2.8, 'today'],
  ['sidetable', 21.6, 8.8, 2.6, 2.6, 0, 0, 1.6, 'today'],
  ['lamp', 17, 13.6, 1.5, 1.5, 0, 0, 5.8, 'today'],
  ['labkettle', 31.2, -15.2, 5.4, 2.2, 64, 0, 6.4, 'fixture'],
  // and where somebody thinks standing up
  ['labboard', -23.5, 14.5, 10, 2.4, 238, 0, 8.6, 'today'],
  ['labdesk', -16.6, 14.4, 6.6, 3, 200, 0, 5.6, 'today'],
  ['labplant', -32.4, 15.6, 3, 3, 0, 0, 7.4, 'today'],
  ['labplant', 28, 13, 3, 3, 40, 0, 7.4, 'today'],
  ['labplant', -20.8, -29.4, 3, 3, 80, 0, 6.2, 'today'],
  ['labcrates', -33.2, -16.2, 5, 4, 295, 0, 5.4, 'today'],
]
const bare = (): Plan['floors']['main'] => ({ walls: [], diag: [], stairs: [], solids: [], things: [], doors: [], devices: [], finishes: [] })
/** The wall of the hall in straight pieces, as the Editor draws it, with a gap for each door and none across the niche. */
const RIM = Array.from({ length: 72 }, (_, i): Point => polar(i * 5, HALL.r))
const ring = RIM.map((a, i) => [a, RIM[(i + 1) % RIM.length], i * 5 + 2.5] as const).filter(([, , deg]) => Math.abs(deg - 180) > 26 && !ROOMS.some((r) => Math.abs((((deg - r.at) % 360) + 540) % 360 - 180) < 5.2))
const around = (o: Point[]) => o.map((a, i) => [a, o[(i + 1) % o.length]] as const)
const NOOK: Point[] = [[-NICHE.half, -36.2], [-NICHE.half, NICHE.to], [NICHE.half, NICHE.to], [NICHE.half, -36.2]]
const walls = [...ring.map(([a, b]) => [a, b] as const), ...around(NOOK).slice(0, 3), ...ROOMS.flatMap((r) => around(roomOutline(r)).slice(1))]

export const LAB: Plan = {
  format: 'house-blueprint', version: 1, id: 'lab', name: 'Your lab', window: [-72, -72, 144],
  site: { house: RIM, shed: [], planned: [], solids: [], trees: [], street: [], shrubs: [], spruces: [], junipers: [], fences: [], gates: [], swing: [] },
  house: {
    levels: { basement: 0, garage: 0, floor: 0 }, basement: [], lowered: [], start: [0, STAGE.z, 0], infill: [],
    zones: { base: [], main: [[RIM, 0, HALL.wall], [NOOK, 0, 24], ...ROOMS.map((r): [Point[], number, number] => [roomOutline(r), 0, r.high])], up: [] },
    flights: [], outside: [], steps: [], sill: 0, head: 0, door: DOOR.high, roofs: {}, gables: [], wells: [], shaped: [], yard: [], posts: [], rails: [], cables: [],
    colors: { wall: '#efe3cb', roof: '#2b3158', trim: '#d9a15a', door: '#4f6d9a' },
  },
  floors: { base: bare(), main: { ...bare(), free: walls.map(([a, b]) => [a[0], a[1], b[0], b[1], [], [], 0.8]), things }, up: bare() },
} as unknown as Plan

/** What each station does hangs on the thing that has its key here, wherever that is put. Keys never change once somebody plays with them. */
export const STATIONS = {
  gate: 'main.labgate.1', bench: 'main.labbench.1', store: 'main.labdrawers.1', machine: 'main.labmachine.1', ring: 'main.labmachine.1', taps: 'main.labtubes.1', jar: 'main.labjar.1',
  finds: 'main.labfinds.1', tank: 'main.labtank.1', screens: 'main.labscreens.1', kettle: 'main.labkettle.1', board: 'main.labboard.1',
} as const
export type StationId = keyof typeof STATIONS
/** What can be moved, but not removed, and why. */
export const KEEP: Partial<Record<StationId, string>> = {
  gate: 'It is the way in. It is also the way out', bench: 'Everything is made on it', store: 'All that you own is in it', machine: 'You will need it, and it knows that', taps: 'The big machine drinks from it', jar: 'Somebody lives there',
}
/** Where one stands to use each of them, on its own plan: to the right of its middle, and in front of it. */
export const REACH: Record<StationId, Point> = {
  gate: [0, 4.6], bench: [0, 6.6], store: [0, 4.6], machine: [0, 9.6], ring: [0, 9.6], taps: [0, 4.6], jar: [0, 3.8], finds: [0, 4.4], tank: [0, 5.6], screens: [0, 5], kettle: [0, 3.6], board: [0, 4],
}
const ASKED: [on: RegExp, at: StationId | DoorId][] = [
  [/^(store|take)$/, 'store'], [/^(made|brew)(:|$)|^(bench:look|gun:take)$/, 'bench'], [/^(drained$|tarp(:|$)|still:|gold:(look|night|fill)$)/, 'machine'], [/^gold:pour$/, 'taps'], [/^(ring:.*|land:downstairs)$/, 'ring'],
  [/^mother:/, 'mother'], [/^grow:/, 'greenhouse'], [/^mix:/, 'range'], [new RegExp(`^(${BEHIND.join('|')})$`), SEAT.id],
]
/** Where in here one does what a step asks for, if it is in here. */
export const askedAt = (on: string) => ASKED.find(([is]) => is.test(on))?.[1] ?? null
const asks = (s: Story) => begun(s).flatMap((q) => stepOf(s, q).step?.on ?? [])
/** What the story wants in here next, and where. */
export const taskIn = (s: Story): { on: string; at: StationId | DoorId } | null => { for (const on of asks(s)) { const at = askedAt(on); if (at) return { on, at } } return null }
/** What is done in the lab. The funnel has a mark of its own down there (labstop.ts). */
export const inLab = (on: string) => on === `land:${UNDER.site}` || on === 'red:blue' || on === 'leave' || !!askedAt(on)
/** Whether the story has something to do down here. What has to be put away can go into a locker upstairs as well. */
export const below = (s: Story) => asks(s).some((on) => on !== 'store' && inLab(on))
export const stationOf = (items: readonly Item[], id: StationId) => items.find((i) => i.key === STATIONS[id])
export const reachOf = (i: Item, id: StationId): Point => turned(i.x, i.z, i.turn, REACH[id])
/** Where one steps out of the gate, as one stands: turn is the way one looks, as for furniture. */
export function landingOf(items: readonly Item[]) {
  const g = stationOf(items, 'gate') ?? original(LAB)[0]
  const [x, z] = reachOf(g, 'gate')
  return { x, z, y: floorAt(x, z), turn: g.turn }
}

// ---------- the floor ----------
/** How high the floor of the hall is: level, but for the landing and its steps. */
export function floorAt(x: number, z: number) {
  const d = Math.hypot(x - STAGE.x, z - STAGE.z) - STAGE.r
  return d <= 0 ? STAGE.y : Math.max(0, STAGE.y - (STAGE.y / STAGE.steps) * Math.ceil(d / STAGE.tread))
}
/** So many degrees away from the gate, to either side. */
const aside = (x: number, z: number) => Math.abs((Math.atan2(x, z) * 180) / Math.PI)
/** How high the stair is there, whoever stands on it or under it, or nothing where there is none. */
export function stairAt(x: number, z: number): number | null {
  const [r, a] = [Math.hypot(x, z), aside(x, z)]
  if (r < GALLERY.r || r > HALL.r || a < STAIR.from || a > GALLERY.to) return null
  return a >= GALLERY.from ? GALLERY.y : STAGE.y + ((GALLERY.y - STAGE.y) * (a - STAIR.from)) / (GALLERY.from - STAIR.from)
}
/** All the floors there are at one spot, for whoever asks which one carries them. */
export const floorsAt = (x: number, z: number): number[] => { const up = stairAt(x, z); return up === null ? [floorAt(x, z)] : [floorAt(x, z), up] }

/** The closest spot in a box that stands askew, as a room does. */
const boxed = (r: Room, half: number, from: number, to: number, x: number, z: number): Point => {
  const [u, v] = turned(0, 0, -inward(r.at), [x - polar(r.at, HALL.r)[0], z - polar(r.at, HALL.r)[1]])
  return within(r, Math.max(-half, Math.min(half, u)), Math.max(from, Math.min(to, -v)))
}
/** Where one ends up who walks there: in the hall, or in one of the rooms that are open. y: one's feet. wide: how far one keeps off the walls. */
export function kept(x: number, z: number, y: number, wide: number, open: readonly RoomId[]): Point {
  const up = stairAt(x, z)
  // up on the gallery or on a stair there is a rail on one side, and the wall on the other
  if (y > GALLERY.y - 2 || (up !== null && aside(x, z) > STAIR.from + 3 && y > up - 1.6)) {
    const r = Math.hypot(x, z) || 1
    const to = Math.max(GALLERY.r + EDGE + wide * 0.6, Math.min(HALL.r - EDGE - wide, r))
    const most = GALLERY.to - (wide / to) * 60
    const a = aside(x, z)
    if (a > most) return polar(Math.sign(x || 1) * most, to)
    return [(x / r) * to, (z / r) * to]
  }
  const spots: Point[] = []
  const r = Math.hypot(x, z) || 1
  // a stair is solid as long as one's head would be in it
  const most = Math.abs(aside(x, z) - STAIR.from) < STAIR.solid - STAIR.from && z > 0 && aside(x, z) > STAIR.from + 1 && aside(x, z) < STAIR.solid && y < (up ?? 99) - 1.6 ? GALLERY.r - wide : HALL.r - EDGE - wide
  if (r <= most) return [x, z]
  spots.push([(x / r) * most, (z / r) * most])
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
  spots.push([clamp(x, -NICHE.half + wide, NICHE.half - wide), clamp(z, NICHE.to + wide, -30)])
  for (const id of open) {
    const o = roomOf(id)
    spots.push(boxed(o, DOOR.half - wide, DOOR.from - HALL.r - 1, 1.2 + wide + 0.5, x, z), boxed(o, o.half - wide, 1.2 + wide, o.long - wide, x, z))
  }
  return spots.toSorted((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0]
}

// ---------- where furniture may go ----------
const disc = (x: number, z: number, r: number, n = 24): Point[] => Array.from({ length: n }, (_, i): Point => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r] })
const bend = (from: number, to: number, side: 1 | -1): Point[] => [...[0, 0.5, 1].map((k) => polar(side * (from + (to - from) * k), GALLERY.r - 0.4)), ...[1, 0.5, 0].map((k) => polar(side * (from + (to - from) * k), HALL.r))]
/** The floor in front of a closet, which its doors need. */
const slabUnder = (side: 1 | -1): Point[] => [polar(side * CLOSET.from, GALLERY.r), polar(side * CLOSET.from, GALLERY.r - 3), polar(side * CLOSET.to, GALLERY.r - 3), polar(side * CLOSET.to, GALLERY.r)]
/** What is built in, and nothing is put on: the landing with its steps, the two stairs, and in front of every door, also of those that are still to come. */
export const FIXED: Point[][] = [disc(STAGE.x, STAGE.z, STAGE.r + STAGE.steps * STAGE.tread), ...([1, -1] as const).flatMap((k) => [bend(STAIR.from, 27, k), bend(27, STAIR.solid, k), slabUnder(k)]), ...[...ROOMS, SEAT].map(doorOutline)]
const FLAT = 0.15
const HALF = 0.5
const inBox = (o: Item, x: number, z: number, more: number) => { const [u, v] = turned(0, 0, -o.turn, [x - o.x, z - o.z]); return Math.abs(u) < o.w / 2 + more && Math.abs(v) < o.d / 2 + more }
/** Whether all of an outline is on the floor of the hall, of the niche, or of one and the same room. */
function indoors(o: Point[]) {
  if (o.every(([x, z]) => x * x + z * z < (HALL.r - EDGE) ** 2 || (Math.abs(x) < NICHE.half && z < -30 && z > NICHE.to))) return true
  return ROOMS.some((r) => o.every(([x, z]) => { const [a, b] = polar(r.at, HALL.r); const [u, v] = turned(0, 0, -inward(r.at), [x - a, z - b]); return Math.abs(u) < r.half && -v > 1.2 && -v < r.long }))
}
/** The ground that is free with nothing on it, by steps of half a foot. It never changes. */
const [SPAN, MID] = [320, 160]
let ground: Uint8Array | undefined
function floor() {
  if (ground) return ground
  ground = new Uint8Array(SPAN * SPAN)
  const all = ROOMS.map((r) => r.id)
  for (let i = 0; i < SPAN; i++) for (let j = 0; j < SPAN; j++) {
    const [x, z] = [(i - MID) * HALF, (j - MID) * HALF]
    const [a, b] = kept(x, z, floorAt(x, z), 1, all)
    if (Math.abs(a - x) + Math.abs(b - z) < 0.01) ground[i * SPAN + j] = 1
  }
  return ground
}
const WALKED = new WeakMap<readonly Item[], (x: number, z: number) => boolean>()
/** What can be walked to from the gate with these things in the way, by steps of half a foot. */
function walked(items: readonly Item[]) {
  const known = WALKED.get(items)
  if (known) return known
  // 1 is free, 2 has been walked
  const seen = Uint8Array.from(floor())
  for (const o of items) if (o.h > FLAT && o.key !== STATIONS.gate) {
    const reach = Math.hypot(o.w, o.d) / 2 + 2
    const [i0, i1, j0, j1] = [o.x - reach, o.x + reach, o.z - reach, o.z + reach].map((v) => Math.max(0, Math.min(SPAN - 1, Math.round(v / HALF) + MID)))
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (seen[i * SPAN + j] && inBox(o, (i - MID) * HALF, (j - MID) * HALF, 1)) seen[i * SPAN + j] = 0
  }
  const cell = (x: number, z: number) => (Math.round(x / HALF) + MID) * SPAN + Math.round(z / HALF) + MID
  const from = landingOf(items)
  const start = cell(from.x, from.z)
  const todo = seen[start] === 1 ? [start] : []
  if (todo.length) seen[start] = 2
  for (let q = todo.pop(); q !== undefined; q = todo.pop()) for (const n of [q - SPAN, q + SPAN, q - 1, q + 1]) if (seen[n] === 1) { seen[n] = 2; todo.push(n) }
  const get = (x: number, z: number) => { const c = cell(x, z); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (seen[c + i * SPAN + j] === 2) return true; return false }
  WALKED.set(items, get)
  return get
}
/** What is wrong with where something stands, in a few words, or nothing. */
export function labProblem(items: readonly Item[], item: Item): string | null {
  const mine = outlineOf(item, 0.12)
  if (!indoors(mine)) return 'Outside the lab'
  if (item.h <= FLAT) return null
  if (item.key !== STATIONS.gate && FIXED.some((f) => overlap(mine, f))) return 'Has to stay clear'
  const other = items.find((o) => o.key !== item.key && o.h > FLAT && o.y < item.y + item.h && o.y + o.h > item.y && overlap(mine, outlineOf(o, 0.12)))
  if (other) return 'Something stands there'
  const get = walked(items)
  for (const id of Object.keys(KEEP) as StationId[]) { const o = stationOf(items, id); if (o && !get(...reachOf(o, id))) return 'Nobody gets past it' }
  return null
}
