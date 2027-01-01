/**
 * Dead ships, put together from rooms: which room is where, what is in between, and what still works in there. A number makes the ship,
 * so the same number is always the same ship. Rules only: what it looks like is in game/places/weekend.ts.
 *
 * What still works are the cleaners. Nobody told them that the trip is over, and to them everything is dirt that isn't a guest.
 */
import { toBall, toPost } from '../play/blaster'
import type { V3 } from '../space/planets'
import type { Point } from '../home/plan'
import { dice } from '../base/rough'

export type RoomKind = 'lock' | 'purser' | 'cabin' | 'pool' | 'galley' | 'laundry' | 'ballroom' | 'casino' | 'bridge'
/** far: how many doors it is from where one comes in. from: the room on the way back there. */
export type Room = { id: number; kind: RoomKind; x: number; z: number; far: number; from: number | null }
export type Slab = { x: number; z: number; w: number; d: number }
export type Derelict = { rooms: Room[]; walls: Slab[]; /** Between which two rooms, and whether one goes through it along x. */ doors: { x: number; z: number; of: [number, number]; along: boolean }[] }
/** Feet from the middle of a room to the middle of the next, how wide a door is, and how thick a wall. */
export const [SIZE, DOOR, THICK] = [32, 8, 1]
/** Where one comes in: the middle of the lock. North is where the ship goes on. */
export const ENTRY: Point = [0, 10]
export const ROOMS = 9
const FILL: RoomKind[] = ['pool', 'galley', 'laundry', 'ballroom', 'casino']

export function derelict(seed: number, many = ROOMS): Derelict {
  const roll = dice(seed)
  const at = (i: number, j: number) => `${i} ${j}`
  const cells: { i: number; j: number; far: number; from: number | null }[] = [{ i: 0, j: 0, far: 0, from: null }, { i: 0, j: 1, far: 1, from: 0 }]
  const taken = new Set(cells.map((c) => at(c.i, c.j)))
  while (cells.length < many) {
    // from the lock there is only one way on, or one could walk past the purser
    const from = 1 + Math.floor(roll() * (cells.length - 1))
    const { i, j, far } = cells[from]
    const [di, dj] = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)[Math.floor(roll() * 4)]
    const [u, v] = [i + di, j + dj]
    if (v < 1 || taken.has(at(u, v))) continue
    taken.add(at(u, v))
    cells.push({ i: u, j: v, far: far + 1, from })
  }
  const last = cells.reduce((best, c, n) => (c.far > cells[best].far ? n : best), 0)
  // somebody's cabin, down a dead end if there is one
  const ends = cells.map((_, n) => n).filter((n) => n > 1 && n !== last)
  const dead = ends.filter((n) => !cells.some((c) => c.from === n))
  const cabin = (dead.length ? dead : ends)[Math.floor(roll() * (dead.length || ends.length))]
  const more = [...FILL]
  for (let n = more.length - 1; n > 0; n--) { const m = Math.floor(roll() * (n + 1)); [more[n], more[m]] = [more[m], more[n]] }
  let next = 0
  const rooms = cells.map(({ i, j, far, from }, id): Room => ({ id, far, from, x: ENTRY[0] + i * SIZE, z: ENTRY[1] - j * SIZE, kind: id === 0 ? 'lock' : id === 1 ? 'purser' : id === last ? 'bridge' : id === cabin ? 'cabin' : more[next++ % more.length] }))
  const doors = rooms.flatMap((r) => (r.from === null ? [] : [{ x: (r.x + rooms[r.from].x) / 2, z: (r.z + rooms[r.from].z) / 2, of: [r.from, r.id] as [number, number], along: r.x !== rooms[r.from].x }]))
  const walls: Slab[] = []
  const seen = new Set<string>()
  for (const r of rooms) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const [x, z] = [r.x + (u * SIZE) / 2, r.z + (v * SIZE) / 2]
    if (seen.has(at(x, z))) continue
    seen.add(at(x, z))
    const side = (off: number, long: number) => walls.push(u ? { x, z: z + off, w: THICK, d: long } : { x: x + off, z, w: long, d: THICK })
    if (!doors.some((d) => d.x === x && d.z === z)) side(0, SIZE + THICK)
    else for (const k of [-1, 1]) side((k * (SIZE + THICK + DOOR)) / 4, (SIZE + THICK - DOOR) / 2)
  }
  return { rooms, walls, doors }
}
export const roomAt = (s: Derelict, x: number, z: number) => s.rooms.find((r) => Math.abs(x - r.x) <= SIZE / 2 && Math.abs(z - r.z) <= SIZE / 2) ?? null
/** Whether nothing stands between two spots. */
export function clear(s: Derelict, [ax, az]: Point, [bx, bz]: Point) {
  return !s.walls.some((w) => {
    let [from, to] = [0, 1]
    for (const [a, b, c, half] of [[ax, bx, w.x, w.w / 2], [az, bz, w.z, w.d / 2]]) {
      if (Math.abs(b - a) < 1e-9) { if (Math.abs(a - c) >= half) return false; continue }
      const [p, q] = [(c - half - a) / (b - a), (c + half - a) / (b - a)]
      from = Math.max(from, Math.min(p, q))
      to = Math.min(to, Math.max(p, q))
    }
    return from < to
  })
}
/** The rooms from one to another, both of them included. There is only ever one way. */
export function way(s: Derelict, a: Room, b: Room): Room[] {
  const up = (r: Room): Room[] => [r, ...(r.from === null ? [] : up(s.rooms[r.from]))]
  const [p, q] = [up(a), up(b)]
  const meet = p.find((r) => q.includes(r))!
  return [...p.slice(0, p.indexOf(meet) + 1), ...q.slice(0, q.indexOf(meet)).reverse()]
}

// ---------- the cleaners ----------
/** asleep: until somebody opens the drawer. rounds: goes about its day. dirt: has seen some. guest: knows its place. off: the trip is over. gone: in pieces. */
export type Mood = 'asleep' | 'rounds' | 'dirt' | 'guest' | 'off' | 'gone'
export type Cleaner = { id: number; home: number; x: number; z: number; yaw: number; mood: Mood; to: Point; wait: number; /** Seconds until it can spray again. */ dry: number; /** Seconds since it last saw what it is after. */ lost: number; /** Whether it has handed out its towel. */ given: boolean; /** What it can still take. */ left: number; /** Which way it sways while it comes closer, so that it is not that easy to hit. */ sway: number }
/** How far it sees and sprays, and how fast it is: faster than somebody who walks, slower than somebody who runs. */
export const [SEES, SPRAYS, FAST, SLOW] = [27, 5, 9.6, 3.4]
/** How often one can be sprayed until one counts as clean. Clean things are folded and put out by the door. */
export const CLEAN = 3
export const cleaners = (s: Derelict): Cleaner[] => s.rooms.filter((r) => FILL.includes(r.kind)).map((r, i) => ({ id: i, home: r.id, x: r.x + 5, z: r.z - 5, yaw: 0, mood: 'asleep', to: [r.x, r.z], wait: 1 + i, dry: 0, lost: 0, given: false, left: TOUGH, sway: i * 1.7 }))
/** The purser has a carpet, and they are not allowed on it. */
const allowed = (r: Room | null) => !!r && r.far > 1
/** One moment in its day. Says so when it sprays. push: keeps it out of the furniture. */
export function work(s: Derelict, c: Cleaner, me: Point, seconds: number, roll: () => number, push: (x: number, z: number) => Point = (x, z) => [x, z]): 'spray' | 'seen' | null {
  if (c.mood !== 'rounds' && c.mood !== 'dirt') return null
  c.dry = Math.max(0, c.dry - seconds)
  const here = roomAt(s, c.x, c.z) ?? s.rooms[c.home]
  const there = roomAt(s, ...me)
  const far = Math.hypot(me[0] - c.x, me[1] - c.z)
  const sees = allowed(there) && far < SEES && clear(s, [c.x, c.z], me)
  let said: 'spray' | 'seen' | null = null
  if (sees) { if (c.mood === 'rounds') said = 'seen'; [c.mood, c.lost] = ['dirt', 0] }
  else if (c.mood === 'dirt' && ((c.lost += seconds) > 6 || !allowed(there))) [c.mood, c.wait] = ['rounds', 0.5]
  let pace = SLOW
  if (c.mood === 'dirt') {
    if (sees && far < SPRAYS && !c.dry) return (c.dry = 2.4), 'spray'
    pace = c.dry > 1.2 ? 0 : FAST
    const next = way(s, here, there!)[1]
    const door = next && s.doors.find((d) => d.of.includes(here.id) && d.of.includes(next.id))
    c.to = sees || !door ? me : Math.hypot(door.x - c.x, door.z - c.z) > 2 ? [door.x, door.z] : [next.x, next.z]
    if (sees && far < SPRAYS - 1.4) pace = 0
    // it doesn't come straight at one, as long as both are in the same room and there is room for it
    if (sees && here === there && far > 8) {
      c.sway += seconds * 2.6
      const [u, v] = [(me[0] - c.x) / far, (me[1] - c.z) / far]
      const [aside, half] = [Math.sin(c.sway) * far * 0.55, SIZE / 2 - 3]
      c.to = [Math.max(here.x - half, Math.min(here.x + half, me[0] - v * aside)), Math.max(here.z - half, Math.min(here.z + half, me[1] + u * aside))]
    }
  } else if (here.id !== c.home) {
    // back to its own room, door by door
    const next = way(s, here, s.rooms[c.home])[1]
    const door = s.doors.find((d) => d.of.includes(here.id) && d.of.includes(next.id))!
    c.to = Math.hypot(door.x - c.x, door.z - c.z) > 2 ? [door.x, door.z] : [next.x, next.z]
  } else if ((c.wait -= seconds) > 0) pace = 0
  else if (Math.hypot(c.to[0] - c.x, c.to[1] - c.z) < 1.5) {
    c.wait = 1 + roll() * 2.5
    c.to = [here.x + (roll() - 0.5) * 20, here.z + (roll() - 0.5) * 20]
  }
  const [dx, dz] = [c.to[0] - c.x, c.to[1] - c.z]
  const left = Math.hypot(dx, dz)
  if (left > 0.05) c.yaw += Math.atan2(Math.sin(Math.atan2(-dx, -dz) - c.yaw), Math.cos(Math.atan2(-dx, -dz) - c.yaw)) * (1 - Math.exp(-7 * seconds))
  if (!pace || left < 0.05) return said
  const step = Math.min(left, pace * seconds)
  const [x, z] = push(c.x + (dx / left) * step, c.z + (dz / left) * step)
  // something stands in the way: then it wasn't worth cleaning there
  if (c.mood === 'rounds' && Math.hypot(x - c.x, z - c.z) < step * 0.4) c.to = [c.x, c.z]
  ;[c.x, c.z] = [x, z]
  return said
}
/** How much one of them takes, and how much of it a bolt takes away: from its barrel, and from its one eye. */
export const [TOUGH, BODY, EYE] = [4, 1, 4]
/** Where the eye sits: so far in front of the middle, and so high. */
const [FRONT, HIGH] = [1.08, 3.7]
/** Whoever a bolt meets first, how far off, and whether it is in the eye. d has a length of 1. */
export function meets(all: Cleaner[], p: V3, d: V3, most: number): { c: Cleaner; far: number; eye: boolean } | null {
  let best: { c: Cleaner; far: number; eye: boolean } | null = null
  for (const c of all) {
    if (c.mood === 'gone') continue
    const body = [toPost(p, d, c.x, c.z, 1.45, 0, 3.4, most), toBall(p, d, [c.x, 3.4, c.z], 1.2, most)].filter((t) => t !== null)
    const eye = toBall(p, d, [c.x - Math.sin(c.yaw) * FRONT, HIGH, c.z - Math.cos(c.yaw) * FRONT], 0.72, most)
    const far = Math.min(...body, eye ?? Infinity)
    if (far < (best?.far ?? Infinity)) best = { c, far, eye: eye !== null && eye <= far + 0.05 }
  }
  return best
}
/** A bolt has hit it. It stops for a moment, and knows from where that came. Says whether that was the end of it. */
export function hurt(c: Cleaner, eye: boolean): boolean {
  c.left -= eye ? EYE : BODY
  if (c.left <= 0) return (c.mood = 'gone'), true
  if (c.mood === 'rounds') c.mood = 'dirt'
  c.lost = 0
  c.dry = Math.max(c.dry, 1.65)
  return false
}
