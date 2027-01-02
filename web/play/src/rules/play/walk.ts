/**
 * Walking around: gravity, a jump, steps up to a foot, and nothing walks through walls, stairs, furniture or ceilings. There can
 * be any number of houses, each on its own lot; the home stands in the middle of the world, unturned.
 */
import { type Block, HOME, type House, inside, turned } from '../home/house'
import { along, arch, type Deck } from '../earth/bridges'
import type { Point } from '../home/plan'
import { flown, type Pack } from '../things/pack'

const SPEED = 5.4 // feet a second, a brisk walk
const RUN = 14
const JUMP = 14.5
const GRAVITY = 32
const RADIUS = 0.62
const TALL = 5.2 // what has to fit through; the eyes are a little higher
const STEP = 1.05
const TICK = 1 / 120
export const EYES = 5.4
const HEAD = EYES + 0.35
const LEAF = 0.34 // how close one gets to an open door: close enough to squeeze by

export type Walker = { x: number; y: number; z: number; vx: number; vy: number; vz: number; grounded: boolean; spare: number }
/** What the player asks for: forward and right from -1 to 1, along the way they face. */
export type Intent = { forward: number; right: number; yaw: number; run: boolean; jump: boolean; /** In water that is deep enough to swim in: how high its surface is, and how far up one looks. */ swim?: { top: number; pitch: number } | null; /** The jetpack that is on: holding the jump goes up. */ fly?: Pack | null; /** In the air with it: down. With the jump as well it stays where it is. */ down?: boolean; /** Weighs a sixth of it. */ light?: boolean; /** Bumps into doors that stand open as well, which is only fair to whoever can see them and go around. */ sees?: boolean }

/** Next to each other in front of the door: to the side, and further back, in feet. */
const BESIDE = [[0, 0], [3, 0], [-3, 0], [0, 3], [3, 3], [-3, 3], [6, 0], [-6, 0]]
/** place: counts those who live here, so that nobody begins inside somebody else. */
export const startWalk = (place = 0, [x, z, turn] = HOME.HOUSE.start): Walker => ({ ...((([u, v], a) => ({ x: x + u * Math.cos(a) + v * Math.sin(a), z: z - u * Math.sin(a) + v * Math.cos(a) }))(BESIDE[place % BESIDE.length], (turn * Math.PI) / 180)), y: 0, vx: 0, vy: 0, vz: 0, grounded: true, spare: 0 })

/** Whether a door, of the house or of the garage, stands open. */
export type Open = (device: string) => boolean

// ---------- what is in the way ----------
/** Where a house stands: the world's x and z of its plan's 0, 0, and its turn in degrees clockwise. */
export type Spot = { x: number; z: number; turn: number }
type Solid = Pick<Block, 'kind' | 'outline' | 'low' | 'high' | 'device' | 'leaf'> & { own?: number; /** Its sides run along the plan, so that the box around it is what it is. */ square: boolean; x0: number; x1: number; z0: number; z1: number }
const solid = ({ kind, outline, low, high, device, leaf, own }: Pick<Block, 'kind' | 'outline' | 'low' | 'high' | 'device' | 'leaf'> & { own?: number }): Solid => {
  const [xs, zs] = [outline.map((p) => p[0]), outline.map((p) => p[1])]
  // the feet follow a slope through the middle of the steps, so the edge of the next step may stand a little proud of it
  const square = outline.every((p, i) => { const q = outline[(i + 1) % outline.length]; return Math.min(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) < 0.6 })
  return { kind, outline, low, device, leaf, own, square, high: kind === 'tread' ? high - 0.35 : high, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }
}
/** open: where there is no ground at all. under: what is dug out beneath the ground, which is still there over it. */
export type Pits = { open: Point[]; under: Point[][] }
/** A piece of the world with its own plan: a house on its lot, or a tile of the map. around: what may be in the way near a spot of it. */
type Lot = { spot: Spot; /** Which way it is turned, worked out once. */ way?: { turn: number; c: number; s: number }; house?: House; pits?: Pits; near: (x: number, z: number) => boolean; /** wide: for something larger than a car. */ around: (x: number, z: number, wide?: boolean) => Iterable<Solid> }
const CELL = 48
const ROOM = 5
/** Looks things up by the piece of ground they are on, since nobody bumps into what is in another room. */
function pieces(solids: Solid[], size: number, room: number) {
  // a table and no names for its cells: it is asked hundreds of times in a picture, and mostly about somewhere else
  const boxes = solids.map((s) => [s.x0 - room, s.z0 - room, s.x1 + room, s.z1 + room].map((v) => Math.floor(v / size)))
  const [i0, j0, i1, j1] = boxes.reduce(([a, b, c, d], [i, j, k, l]) => [Math.min(a, i), Math.min(b, j), Math.max(c, k), Math.max(d, l)], [Infinity, Infinity, -Infinity, -Infinity])
  const wide = i1 - i0 + 1
  const cells: (Solid[] | undefined)[] = []
  solids.forEach((s, n) => {
    const [a, b, c, d] = boxes[n]
    for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) (cells[(j - j0) * wide + i - i0] ??= []).push(s)
  })
  return (x: number, z: number) => {
    const i = Math.floor(x / size), j = Math.floor(z / size)
    return i < i0 || j < j0 || i > i1 || j > j1 ? undefined : cells[(j - j0) * wide + i - i0]
  }
}
/** The walls under the slopes of a roof, whose tops climb along with it: in short pieces, each as high as it is there. */
const gables = (house: House) => house.GABLES.flatMap(([line]) => line.slice(1).flatMap((b, i) => {
  const a = line[i]
  const across = Math.abs(a[1] - b[1]) < 0.02 ? 1 : 0
  /** Whether it has the open air on one side. */
  const outer = (p: number[], q: number[]) => [-0.8, 0.8].some((d) => { const m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; m[across] += d; return !house.ZONES.some((z) => inside(z.outline, ...m)) })
  // where one of them starts higher than those next to it there is a window, and that is in the way as well
  const foot = outer(a, b) ? Math.min(...house.GABLES.flatMap(([l]) => l.slice(1).flatMap((q, j) => (Math.abs(l[j][across] - a[across]) < 0.02 && Math.abs(q[across] - a[across]) < 0.02 && outer(l[j], q) ? [l[j][2], q[2]] : [])))) : Infinity
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8))
  const at = (k: number) => a.map((v, j) => v + ((b[j] - v) * k) / n)
  return Array.from({ length: n }, (_, k) => {
    const [p, q] = [at(k), at(k + 1)]
    const [dx, dz] = [q[0] - p[0], q[1] - p[1]]
    const l = Math.hypot(dx, dz) || 1
    const [u, v] = [(-dz / l) * 0.2, (dx / l) * 0.2]
    return solid({ kind: 'wall', outline: [[p[0] + u, p[1] + v], [q[0] + u, q[1] + v], [q[0] - u, q[1] - v], [p[0] - u, p[1] - v]], low: Math.min(p[2], q[2], foot), high: Math.max(p[3], q[3]) - 0.2 })
  }).filter((s) => s.high > s.low + 0.05)
}))
function lot(house: House, spot: Spot, solids: () => Solid[]): Lot {
  let [of, at] = [null as Solid[] | null, (() => undefined) as ReturnType<typeof pieces>]
  const all = [...solids().flatMap((s): Point[] => [[s.x0, s.z0], [s.x1, s.z1]]), ...house.TRUNKS.map(([x, z]): Point => [x, z])]
  const [x0, x1, z0, z1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))].map((v, i) => v + (i % 2 ? 6 : -6))
  return { house, spot, near: (x, z) => x > x0 && x < x1 && z > z0 && z < z1, around: (x, z, wide) => {
    const now = solids()
    if (wide) return now
    if (of !== now) [of, at] = [now, pieces(now, 6, ROOM)]
    return at(x, z) ?? []
  } }
}
const fixed = [...HOME.BLOCKS.filter((b) => !b.movable).map(solid), ...gables(HOME)]
let furnished = [...HOME.BLOCKS.map(solid), ...gables(HOME)]
/** Changes what stands in the way at home, when it is furnished differently. */
export function furnishWalk(things: Block[]) {
  furnished = [...fixed, ...things.map(solid)]
}
const lots = new Map<string, Lot>([['home', lot(HOME, { x: 0, z: 0, turn: 0 }, () => furnished)]])
/** Puts another house in the world. */
export function addLot(name: string, house: House, spot: Spot) {
  const solids = [...house.BLOCKS.map(solid), ...gables(house)]
  lots.set(name, lot(house, spot, () => solids))
}
export type Bare = Pick<Block, 'kind' | 'outline' | 'low' | 'high'> & { /** The building it is, on the map. */ own?: number }
/** The buildings that are more than a lump right now, as somebody has raised them with their rooms. */
const hollow = new Set<number>()
export const hollowOut = (own: number, on: boolean) => void (on ? hollow.add(own) : hollow.delete(own))
/** Puts a tile of the map in the world: things that are only solid, looked up by the piece of ground they are on. */
export function addGround(name: string, blocks: Bare[], spot: Spot, pits?: Pits) {
  const at = pieces(blocks.map(solid), CELL, 4)
  lots.set(name, { spot, pits, near: (x, z) => !!at(x, z), around: (x, z) => { const all = at(x, z) ?? []; return hollow.size ? all.filter((s) => !s.own || !hollow.has(s.own)) : all } })
}
/** Moves a lot or a tile. The middle of the world goes along with whoever walks in it, so everything else moves now and then. */
export function moveLot(name: string, spot: Spot) {
  const l = lots.get(name)
  if (l) l.spot = spot
}
/** Every house that has been put in the world, and where. */
export const housesHere = () => [...lots].flatMap(([id, l]) => (l.house ? [{ id, house: l.house, spot: l.spot }] : []))
export const dropLot = (name: string) => void (lots.delete(name), decks.delete(name))
let left: Solid[] = []
let moving: Solid[] = []
let loose: Solid[] = []
/** Things that stand about but not for good, like parked cars. */
export function looseWalk(blocks: Bare[]) {
  left = blocks.map(solid)
  loose = [...left, ...moving]
}
/** Things on the move, told anew all the time. */
export function movingWalk(blocks: Bare[]) {
  moving = blocks.map(solid)
  loose = [...left, ...moving]
}

const decks = new Map<string, { deck: Deck; x0: number; x1: number; z0: number; z1: number }[]>()
/** The bridges of a tile, and what lies on top of its retaining walls. */
export const addDecks = (name: string, all: Deck[]) => void (all.length ? decks.set(name, all.map((deck) => {
  const [xs, zs] = [0, 1].map((k) => deck.line.map((p) => p[k]))
  return { deck, x0: Math.min(...xs) - deck.half, x1: Math.max(...xs) + deck.half, z0: Math.min(...zs) - deck.half, z1: Math.max(...zs) + deck.half }
})) : decks.delete(name))
let land = (_x: number, _z: number) => 0
/** Says who knows how high the land is, which nothing here cares about except bridges: they go straight on where it falls away. */
export const landBy = (height: typeof land) => void (land = height)
/** The bridges somebody could be on there, and how high over the land they are. */
function decksAt(x: number, z: number, room = 0, stairs = false) {
  const out: { deck: Deck; spot: Spot; high: number }[] = []
  for (const [name, all] of decks) {
    const l = lots.get(name)
    if (!l) continue
    const { spot } = l, { u, v } = within(l, x, z)
    for (const { deck, x0, x1, z0, z1 } of all) {
      if ((stairs && !deck.stairs) || x0 - room > u || x1 + room < u || z0 - room > v || z1 + room < v) continue
      const { line, over, half } = deck
      const on = along(line, over.part, u, v)
      if (on.far > half + room || (deck.stairs === 'flight' && on.far > Math.abs(on.across) + 0.15)) continue
      const [a, b] = over.ends.map((p) => land(...turned(spot.x, spot.z, spot.turn, p)))
      out.push({ deck, spot, high: a + (b - a) * on.part + arch(over, on.part) - land(x, z) })
    }
  }
  return out
}
/** How high over the land the road is on the bridge there; 0 where there is none. */
export const deckOver = (x: number, z: number) => Math.max(0, ...decksAt(x, z).map((d) => d.high))

/** How high the stairs there are over the ground, for whoever only goes along a way and doesn't know that it climbs. */
export const stairsOver = (x: number, z: number) => Math.max(0, ...decksAt(x, z, 0, true).map((d) => d.high))

const local = ({ x, z, turn }: Spot, u: number, v: number): Point => (turn ? turned(0, 0, -turn, [u - x, v - z]) : [u - x, v - z])
/** The same for one of the lots, without a pair made for it: it is asked about every lot hundreds of times in a picture. Read it before asking again. */
const found = { u: 0, v: 0 }
function within(l: Lot, x: number, z: number) {
  const { spot } = l, a = x - spot.x, b = z - spot.z
  if (!spot.turn) { found.u = a; found.v = b; return found }
  if (l.way?.turn !== spot.turn) { const r = (-spot.turn * Math.PI) / 180; l.way = { turn: spot.turn, c: Math.cos(r), s: Math.sin(r) } }
  const { c, s } = l.way!
  found.u = a * c - b * s
  found.v = a * s + b * c
  return found
}
/** The lots around a spot, with the spot as each one's own plan has it. */
const here = (x: number, z: number) => {
  const out: { l: Lot; p: Point }[] = []
  for (const l of lots.values()) {
    const { u, v } = within(l, x, z)
    if (l.near(u, v)) out.push({ l, p: [u, v] })
  }
  return out
}
const over = (s: Solid, x: number, z: number) => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && inside(s.outline, x, z)

/** Whether there is nothing but air at a spot, for a camera that follows someone. but: a spot whose own house doesn't count. */
export function air(x: number, y: number, z: number, open: Open = () => false, but?: Point) {
  const by = (s: Solid, u: number, v: number) => y > s.low && y < s.high && u > s.x0 - 0.2 && u < s.x1 + 0.2 && v > s.z0 - 0.2 && v < s.z1 + 0.2 && s.kind !== 'thing'
  for (const s of loose) if (by(s, x, z) && inside(s.outline, x, z)) return false
  let ground = true
  for (const { l, p: [u, v] } of here(x, z)) {
    if (but && l.house && l.near(...local(l.spot, ...but))) continue
    for (const s of l.around(u, v)) if (by(s, u, v) && !(s.device && open(s.device)) && ((l.house && s.square) || inside(s.outline, u, v))) return false
    if (l.pits && (inside(l.pits.open, u, v) || (y < -1 && l.pits.under.some((q) => inside(q, u, v))))) ground = false
    if (!l.house) continue
    const { PIT, ZONES, ROOFS } = l.house
    if (inside(PIT, u, v)) ground = false
    for (const q of ZONES) if ((inside(q.under, u, v) && Math.abs(y - q.ceiling) < 0.4) || (inside(q.outline, u, v) && Math.abs(y - q.y) < 0.3)) return false
    for (const r of ROOFS) if (inside(r.outline, u, v) && Math.abs(y - r.height(u, v)) < 0.5) return false
  }
  return !ground || y >= 0.3
}

/** Whether a spot is inside a wall of a house, and not only close to one. */
export const walled = (x: number, y: number, z: number) => here(x, z).some(({ l, p }) => { for (const s of l.around(...p)) if (s.kind === 'wall' && y > s.low && y < s.high && over(s, ...p)) return true; return false })

/** Whether a spot is inside of something that somebody of that height would bump into. Whoever is caught between things on all sides is pushed nowhere, so push alone doesn't tell. */
export function taken(x: number, y: number, z: number, tall = TALL) {
  const by = (s: Solid, u: number, v: number) => s.high > y + STEP && s.low < y + tall && over(s, u, v)
  for (const s of loose) if (by(s, x, z)) return true
  return here(x, z).some(({ l, p }) => { for (const s of l.around(...p)) if (!s.device && by(s, ...p)) return true; return false })
}

/** How high somebody stands there who only goes along a way, on the stairs, steps and floors that it leads over. was: how high they stood a moment ago. */
export function footing(x: number, z: number, was: number) {
  const stairs = stairsOver(x, z)
  return Math.max(stairs, support(x, z, Math.max(was, stairs)))
}

/** The highest thing underfoot that can be stepped onto from this height. */
export function support(x: number, z: number, feet: number, step = STEP, slope = step) {
  const near = here(x, z)
  let best = feet + step >= 0 && !near.some(({ l, p }) => (l.house && inside(l.house.PIT, ...p)) || (l.pits && inside(l.pits.open, ...p))) ? 0 : -Infinity
  const take = (h: number) => {
    if (h <= feet + step && h > best) best = h
  }
  for (const s of loose) if (over(s, x, z)) take(s.high)
  for (const { high } of decksAt(x, z)) if (high <= feet + slope && high > best) best = high
  for (const { l, p } of near) {
    if (l.house) for (const s of l.house.SURFACES) if (inside(s.outline, ...p)) take(s.height(...p))
    for (const s of l.around(...p)) if (over(s, ...p)) take(s.high)
  }
  return best
}

/** The lowest thing overhead. */
function ceiling(x: number, z: number, feet: number) {
  let best = Infinity
  const take = (h: number) => {
    if (h >= feet + STEP && h < best) best = h
  }
  for (const { l, p } of here(x, z)) {
    for (const s of l.around(...p)) if (!s.device && over(s, ...p)) take(s.low)
    if (!l.house) continue
    for (const q of l.house.ZONES) if (inside(q.under, ...p)) take(q.ceiling)
    for (const w of l.house.WELLS) if (inside(w.outline, ...p)) take(w.height(...p))
    for (const r of l.house.ROOFS) if (inside(r.outline, ...p)) take(r.height(...p) - 0.35)
  }
  return best
}

/** How high the feet can get there before the head is at whatever is over it. */
export const upTo = (x: number, z: number, feet: number) => ceiling(x, z, feet) - HEAD
/** Whether there is something over somebody who stands there. */
export const overhead = (x: number, z: number, feet: number) => ceiling(x, z, feet) < Infinity
/** How high the eyes can be there, from the feet up: one ducks under a low ceiling instead of looking through it. */
export const headroom = (x: number, z: number, feet: number, tall = EYES) => Math.max(2, Math.min(tall, ceiling(x, z, feet) - feet - 0.45))

/** Whether a body in the air has room there between what is over a room and what is on top of that: the wall over a wide opening, the space under a roof, and the roof itself. Whoever comes from the side bumps into those too. */
function fits(x: number, z: number, feet: number) {
  const [low, high] = [feet + STEP, feet + TALL - 0.2]
  for (const { l, p } of here(x, z)) {
    if (!l.house) continue
    const { ZONES, ROOFS, FLIGHTS } = l.house
    const roofs = ROOFS.filter((r) => inside(r.outline, ...p)).map((r) => r.height(...p))
    if (roofs.some((h) => h > low && h - 0.35 < high)) return false
    for (const q of ZONES) {
      if (q.ceiling >= high || !inside(q.under, ...p)) continue
      const top = Math.min(...ZONES.filter((o) => o.y > q.ceiling - 0.5 && inside(o.outline, ...p)).map((o) => o.y), ...FLIGHTS.filter((f) => inside(f.area, ...p)).map((f) => f.height(...p)).filter((h) => h > q.ceiling - 0.5), ...roofs.filter((h) => h > q.ceiling && h < q.ceiling + 9))
      if ((top < Infinity ? top : q.ceiling + 0.4) > low) return false
    }
  }
  return true
}

/** What has to keep clear of things: a circle, from the height it can step over up to its top. */
export type Round = { x: number; y: number; z: number }
function clear(w: Round, solids: Iterable<Solid>, open: Open, radius: number, tall: number, step: number, sees = false) {
  // doors that stand open first, so that whoever is caught between one and a wall is on this side of the wall
  if (sees) for (const s of solids) if (s.leaf && s.high > w.y + step && s.low < w.y + tall && open(s.device!)) keep(w, s.leaf, Math.min(radius, LEAF))
  for (const s of solids) {
    if (s.device && open(s.device)) continue
    // things on a wall are in the way of the eyes too, but there are rooms whose ceiling is no higher than that
    if (s.high <= w.y + step || s.low >= w.y + tall + (s.kind === 'thing' && tall === TALL ? HEAD - TALL : 0)) continue
    if (w.x < s.x0 - radius || w.x > s.x1 + radius || w.z < s.z0 - radius || w.z > s.z1 + radius) continue
    keep(w, s.outline, radius)
  }
}
function keep(w: Round, outline: Point[], radius: number) {
  let near = Infinity
  let [px, pz] = [0, 0]
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length]
    const [ex, ez] = [bx - ax, bz - az]
    const k = Math.max(0, Math.min(1, ((w.x - ax) * ex + (w.z - az) * ez) / (ex * ex + ez * ez || 1)))
    const [qx, qz] = [ax + ex * k, az + ez * k]
    const d = Math.hypot(w.x - qx, w.z - qz)
    if (d < near) [near, px, pz] = [d, qx, qz]
  })
  const within = inside(outline, w.x, w.z)
  if ((near >= radius && !within) || near < 1e-9) return
  const out = (within ? -near - radius : radius - near) / near
  w.x += (w.x - px) * out
  w.z += (w.z - pz) * out
}
/** The same for things that only the one who asks knows of, as on other worlds. */
export function keepOut(w: Round, blocks: Bare[], radius = RADIUS, tall = TALL, step = STEP) {
  clear(w, blocks.map(solid), () => false, radius, tall, step)
}
/** Moves something round out of anything at its height. */
export function push(w: Round, open: Open, radius = RADIUS, tall = TALL, step = STEP, sees = false) {
  clear(w, loose, open, radius, tall, step)
  for (const { deck, spot, high } of decksAt(w.x, w.z, 2)) {
    if (w.y > high + 3.2 || w.y + tall < high - 1) continue
    for (const [a, b] of deck.rails) {
      const [p, q] = [a, b].map((o) => turned(spot.x, spot.z, spot.turn, o))
      const [ex, ez] = [q[0] - p[0], q[1] - p[1]]
      const k = Math.max(0, Math.min(1, ((w.x - p[0]) * ex + (w.z - p[1]) * ez) / (ex * ex + ez * ez || 1)))
      const [dx, dz] = [w.x - p[0] - ex * k, w.z - p[1] - ez * k]
      const d = Math.hypot(dx, dz)
      if (d >= radius + 0.45 || d < 1e-6) continue
      w.x += (dx / d) * (radius + 0.45 - d)
      w.z += (dz / d) * (radius + 0.45 - d)
    }
  }
  for (const { l, p } of here(w.x, w.z)) {
    const q = { x: p[0], y: w.y, z: p[1] }
    clear(q, l.around(...p, radius > ROOM - 0.4), open, radius, tall, step, sees)
    if (w.y < 4 && l.house)
      for (const [x, z, r] of l.house.TRUNKS) {
        const d = Math.hypot(q.x - x, q.z - z)
        if (d >= r + radius || d === 0) continue
        q.x = x + ((q.x - x) / d) * (r + radius)
        q.z = z + ((q.z - z) / d) * (r + radius)
      }
    if (q.x !== p[0] || q.z !== p[1]) [w.x, w.z] = turned(l.spot.x, l.spot.z, l.spot.turn, [q.x, q.z])
  }
}

/** Where somebody in the air last had room around them. */
const safe = new WeakMap<Walker, Point>()
/** How deep one is in it with one's head out: whatever is less deep than that, one stands in. */
export const AFLOAT = 4.4
const STROKE = [7.5, 11]
/** Whether somebody swims there, instead of standing in it. */
export const swims = (w: Round, top: number) => w.y < top - AFLOAT + 0.25 && support(w.x, w.z, w.y) < top - AFLOAT + 0.05
/** Under water one goes where one looks, and up with the jump. Whoever does nothing stays where they are. */
function stroke(w: Walker, want: Intent, { top, pitch }: { top: number; pitch: number }, open: Open) {
  const size = Math.max(1, Math.hypot(want.forward, want.right))
  const speed = STROKE[+want.run] / size
  const [sin, cos] = [Math.sin(want.yaw), Math.cos(want.yaw)]
  const [flat, up] = [Math.cos(pitch) * want.forward, Math.sin(pitch) * want.forward]
  const grip = 1 - Math.exp(-3.4 * TICK)
  w.vx += ((-sin * flat + cos * want.right) * speed - w.vx) * grip
  w.vz += ((-cos * flat - sin * want.right) * speed - w.vz) * grip
  w.vy += (Math.max(-1, Math.min(1, up + (want.jump ? 1 : 0))) * speed - w.vy) * grip
  w.x += w.vx * TICK
  w.z += w.vz * TICK
  push(w, open)
  push(w, open)
  const [floor, over] = [support(w.x, w.z, w.y), ceiling(w.x, w.z, w.y) - HEAD]
  const next = Math.min(w.y + w.vy * TICK, top - AFLOAT, Math.max(over, floor))
  if (next !== w.y + w.vy * TICK) w.vy = 0
  w.y = Math.max(next, floor)
  w.grounded = false
}
function tick(w: Walker, want: Intent, open: Open) {
  if (want.swim && !want.fly && swims(w, want.swim.top)) return stroke(w, want, want.swim, open)
  const size = Math.max(1, Math.hypot(want.forward, want.right))
  const up = !!want.fly && !w.grounded
  const speed = (up ? want.fly!.fast : want.run ? RUN : SPEED) / size
  const [sin, cos] = [Math.sin(want.yaw), Math.cos(want.yaw)]
  const tx = (-sin * want.forward + cos * want.right) * speed
  const tz = (-cos * want.forward - sin * want.right) * speed
  const grip = 1 - Math.exp(-(w.grounded ? 20 : up ? 1.6 : 3) * TICK)
  w.vx += (tx - w.vx) * grip
  w.vz += (tz - w.vz) * grip
  const pushed = want.fly && (want.jump || (up && want.down)) ? flown(w.vy, w.y - Math.max(-60, support(w.x, w.z, w.y)), TICK, want.fly.high, want.jump, up && !!want.down) : null
  if (pushed !== null) {
    // whatever pulls at them further down has been thought of
    w.vy = pushed + (want.light ? GRAVITY / 6 : GRAVITY) * TICK
    w.grounded = false
  } else if (want.jump && w.grounded) {
    w.vy = JUMP
    w.grounded = false
  }
  const [x, z] = [w.x, w.z]
  w.x += w.vx * TICK
  w.z += w.vz * TICK
  push(w, open, RADIUS, TALL, STEP, want.sees)
  push(w, open, RADIUS, TALL, STEP, want.sees)
  if (w.grounded) safe.delete(w)
  else if (fits(w.x, w.z, w.y)) safe.set(w, [w.x, w.z])
  else if (!fits(x, z, w.y)) {
    // whoever has slipped in goes back to where there last was room
    const last = safe.get(w)
    if (last && Math.hypot(last[0] - w.x, last[1] - w.z) < 1.5 && fits(...last, w.y)) [w.x, w.z] = last
  } else {
    // along it, if there is a way
    if (fits(w.x, z, w.y)) [w.z, w.vz] = [z, 0]
    else if (fits(x, w.z, w.y)) [w.x, w.vx] = [x, 0]
    else [w.x, w.z, w.vx, w.vz] = [x, z, 0, 0]
  }
  const floor = support(w.x, w.z, w.y)
  w.vy -= (want.light ? GRAVITY / 6 : GRAVITY) * TICK
  if (up && pushed === null && w.vy < -16) w.vy = -16 // it comes down gently too
  let next = w.y + w.vy * TICK
  if (w.vy > 0 && next + HEAD > ceiling(w.x, w.z, w.y)) {
    w.vy = 0
    next = w.y
  }
  // walking down a step keeps the feet on the floor instead of falling a few inches
  if (next <= floor || (w.grounded && w.vy <= 0 && w.y - floor < STEP)) {
    w.y = floor
    w.vy = 0
    w.grounded = true
  } else {
    w.y = next
    w.grounded = false
  }
}

type Body = { x: number; y: number; z: number; yaw?: number; pitch?: number; spare: number }
/** Where things were before their last step. Not kept on them, as they get saved. */
const before = new WeakMap<object, [x: number, y: number, z: number, yaw: number, pitch: number]>()
/** Runs something in small even steps, so that it behaves the same at any frame rate. */
export function steady(w: Body, seconds: number, step: (tick: number) => void) {
  w.spare += Math.min(seconds, 0.1)
  while (w.spare >= TICK) {
    before.set(w, [w.x, w.y, w.z, w.yaw ?? 0, w.pitch ?? 0])
    step(TICK)
    w.spare -= TICK
  }
}
/** Where to draw something: between its last two steps, by the time that has passed. Without it, it stands still for a frame now and then on a fast screen. */
export function between<B extends Body>(w: B): B {
  const was = before.get(w)
  if (!was || Math.abs(was[0] - w.x) + Math.abs(was[1] - w.y) + Math.abs(was[2] - w.z) > 6) return w // it was put somewhere else
  const k = Math.min(1, w.spare / TICK)
  const mid = (i: number, to: number) => was[i] + (to - was[i]) * k
  const turn = Math.atan2(Math.sin((w.yaw ?? 0) - was[3]), Math.cos((w.yaw ?? 0) - was[3]))
  return { ...w, x: mid(0, w.x), y: mid(1, w.y), z: mid(2, w.z), ...(w.yaw !== undefined && { yaw: was[3] + turn * k }), ...(w.pitch !== undefined && { pitch: mid(4, w.pitch) }) }
}
export const walk = (w: Walker, want: Intent, seconds: number, open: Open = () => false) => steady(w, seconds, () => tick(w, want, open))
