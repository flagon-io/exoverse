/**
 * How things really stand. Saved homes keep their data as it is, and some of it was drawn by hand: a television on the bare floor, a sink
 * that only lies on a cabinet, a computer that nobody gave a screen. This works out, each time a home is drawn or walked through, what
 * is under, around and next to each of those. What comes out is for looking at and bumping into, never for saving.
 */
import { inside, turned } from './house'
import type { Item } from './layout'
import type { Floor, Plan, Point } from './plan'
import { basinOf, tapOf } from './uses'

type Rect = [x0: number, z0: number, x1: number, z1: number]
/** What the things around something make of it. */
export type Around = {
  /** A television on a wall has no foot. */
  hung?: true
  /** One with nothing under it stands on this. */
  stand?: { w: number; d: number; h: number; look?: number }
  /** A sink that has its water from a faucet of its own. */
  tap?: false
  /** A faucet: how far below its foot the bottom of the basin is. */
  into?: number
  /** Where basins hang in a worktop, from its middle. */
  holes?: Rect[]
  /** It has been worked out already. */
  done?: true
}
/** What can have a basin in it. */
const HOSTS = () => ['cabinet', 'counter', 'island']
const DESKS = () => ['desk', 'darkdesk', 'standdesk', 'table', 'worktable', 'desktop', 'garagedesk', 'workbench']
const CHAIRS = () => ['greenchair', 'gamer', 'chair', 'redchair', 'stool', 'armchair', 'bistro']
/** What somebody sees their computer on, or what is one with a place of its own. */
const SCREENS = () => ['monitor', 'laptop', 'pcshelf', 'wallpc']
const local = (i: Pick<Item, 'x' | 'z' | 'turn'>, x: number, z: number): Point => turned(0, 0, -i.turn, [x - i.x, z - i.z])
const clamp = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)))
const over = (i: Item, x: number, z: number, more = 0) => { const [u, v] = local(i, x, z); return Math.abs(u) < i.w / 2 + more && Math.abs(v) < i.d / 2 + more }

/** What a plan says about the rooms that things stand in. */
export type Rooms = {
  floorAt: (layer: Floor, x: number, z: number) => number | undefined
  /** Whether there is wall at a spot, at some height. open: also where a door or a window is. */
  wall: (layer: Floor, x: number, z: number, y?: number) => boolean
  /** Worktops that are built in. */
  counters: { layer: Floor; outline: Point[]; low: number; high: number }[]
  gaps: { layer: Floor; at: Point }[]
  gear: { id: string; kind: string; layer: Floor; x: number; y: number; z: number; w: number; h: number; d: number; turn: number }[]
}
export function roomsOf(plan: Plan): Rooms {
  const [zones, floors] = [plan.house.zones, plan.floors]
  const layers = Object.keys(floors) as Floor[]
  return {
    floorAt: (layer, x, z) => zones[layer]?.find(([o]) => inside(o, x, z))?.[1] ?? (layer === 'main' ? (plan.house.outside.find(([o]) => inside(o, x, z))?.[1] ?? 0) : undefined),
    wall: (layer, x, z, y) => floors[layer].walls.some(([x1, z1, x2, z2, gaps, windows, thick]) => {
      const flat = Math.abs(z1 - z2) < Math.abs(x1 - x2)
      const long = Math.hypot(x2 - x1, z2 - z1) || 1
      const k = ((x - x1) * (x2 - x1) + (z - z1) * (z2 - z1)) / long
      if (k < -0.2 || k > long + 0.2 || Math.abs((x - x1) * (z2 - z1) - (z - z1) * (x2 - x1)) / long > thick / 24 + 0.06) return false
      const u = flat ? x : z
      const up = y === undefined ? undefined : y - (zones[layer].find(([o]) => inside(o, x, z))?.[1] ?? plan.house.levels[layer === 'up' ? 'upper' : 'primary'] ?? 1)
      return !gaps.some(([a, b]) => u > Math.min(a, b) && u < Math.max(a, b)) && !(up !== undefined && windows.some(([a, b, sill = plan.house.sill, head = plan.house.head]) => u > Math.min(a, b) && u < Math.max(a, b) && up > sill && up < head))
    }) || floors[layer].solids.some(([o, low, high, kind]) => kind !== 'glass' && kind !== 'counter' && high - low > 4 && (y === undefined || (y > low && y < high)) && inside(o, x, z)),
    counters: layers.flatMap((layer) => floors[layer].solids.filter(([, low, high, kind]) => kind === 'counter' && high - low > 0.5).map(([outline, low, high]) => ({ layer, outline, low, high }))),
    gaps: layers.flatMap((layer) => floors[layer].doors.map(([, x, z, width, closed]) => ({ layer, at: turned(x, z, closed, [width / 2, 0]) }))),
    gear: layers.flatMap((layer) => floors[layer].devices.filter((d) => d.size).map((d) => ({ id: d.id, kind: d.kind, layer, x: d.at[0], y: d.y, z: d.at[1], w: d.size![0], h: d.size![1], d: d.size![2], turn: d.turn }))),
  }
}
const known = () => (store ??= new WeakMap())
let store: WeakMap<Plan, Rooms> | undefined
const rooms = (plan: Plan) => { const all = known(); let r = all.get(plan); if (!r) all.set(plan, (r = roomsOf(plan))); return r }

// ---------- sinks ----------
/** The worktop that a sink is in, if its middle is over one that is about as high. */
function hostOf(sink: Item, all: readonly Item[], r: Rooms) {
  const near = (top: number, low: number) => (sink.h < 1.5 ? Math.abs(sink.y - top) < 0.4 : Math.abs(sink.y + sink.h - top) < 0.7 && low < sink.y + sink.h)
  const thing = all.find((o) => o.key !== sink.key && o.layer === sink.layer && HOSTS().includes(o.kind) && near(o.y + o.h, o.y) && over(o, sink.x, sink.z))
  const built = thing ? undefined : r.counters.find((c) => c.layer === sink.layer && near(c.high, c.low) && inside(c.outline, sink.x, sink.z))
  return thing ? { thing, top: thing.y + thing.h } : built ? { top: built.high } : null
}
/** The basin alone, as large as fits into that worktop. */
function hang(sink: Item, all: readonly Item[], r: Rooms): Item {
  const host = hostOf(sink, all, r)
  if (!host) return sink
  if (!host.thing) return sink.h < 1.5 ? sink : { ...sink, y: host.top, h: 0.06, d: Math.min(sink.d, 1.8) }
  const o = host.thing
  const turn = o.kind === 'cabinet' ? o.turn : o.turn + Math.round((sink.turn - o.turn) / 90) * 90
  const across = Math.round((turn - o.turn) / 90) % 2 !== 0
  const [long, deep] = across ? [o.d, o.w] : [o.w, o.d]
  const [w, d] = [Math.min(sink.w, long - 0.3), Math.min(sink.d, deep - 0.28)]
  const [p, q] = across ? [d / 2, w / 2] : [w / 2, d / 2]
  const [u, v] = local(o, sink.x, sink.z)
  const [x, z] = turned(o.x, o.z, o.turn, [clamp(u, -o.w / 2 + p + 0.15, o.w / 2 - p - 0.15), clamp(v, -o.d / 2 + q + 0.12, o.d / 2 - q - 0.14)])
  return { ...sink, x, z, w, d, turn: ((turn % 360) + 360) % 360, y: host.top, h: 0.06 }
}
/** A faucet, with its spout over the basin that it belongs to. */
function reach(f: Item, sink: Item): Item {
  const b = basinOf(sink)
  const top = sink.h < 1.5 ? sink.y : sink.y + sink.h
  const y = Math.abs(f.y - top) < 0.3 ? f.y : top
  const at = (p: Point) => local(sink, ...turned(f.x, f.z, f.turn, p))
  const m = Math.min(0.3, (b.x[1] - b.x[0]) / 4, (b.z[1] - b.z[0]) / 4)
  const within = ([x, z]: Point, by: number) => x > b.x[0] + by && x < b.x[1] - by && z > b.z[0] + by && z < b.z[1] - by
  const into = sink.y + b.floor - y
  let foot = at([0, 0.1 - f.d / 2])
  if (within(at([0, f.d / 2 - 0.15]), m / 2) && !within(foot, -0.05)) return { ...f, y, as: { into, done: true } }
  if (within(foot, -0.05)) foot = [clamp(foot[0], b.x[0] + m, b.x[1] - m), b.z[0] - 0.2]
  const to: Point = [clamp(foot[0], b.x[0] + m, b.x[1] - m), clamp(foot[1], b.z[0] + m, b.z[1] - m)]
  const long = Math.hypot(to[0] - foot[0], to[1] - foot[1])
  const [ux, uz] = [(to[0] - foot[0]) / long, (to[1] - foot[1]) / long]
  const [x, z] = turned(sink.x, sink.z, sink.turn, [foot[0] + ux * ((long + 0.25) / 2 - 0.1), foot[1] + uz * ((long + 0.25) / 2 - 0.1)])
  return { ...f, x, z, y, d: long + 0.25, turn: sink.turn + (Math.atan2(-ux, uz) * 180) / Math.PI, as: { into, done: true } }
}
const faucetOf = (sink: Item, all: readonly Item[]) => all.filter((o) => o.kind === 'faucet' && o.layer === sink.layer && Math.abs(o.y - sink.y) < 4 && over(sink, o.x, o.z, 1.3)).sort((a, b) => Math.hypot(a.x - sink.x, a.z - sink.z) - Math.hypot(b.x - sink.x, b.z - sink.z))[0]

// ---------- screens ----------
/** What a screen stands on: anything whose top is right under its foot. */
const under = (i: Item, all: readonly Item[], r: Rooms) =>
  all.some((o) => o !== i && o.key !== i.key && o.layer === i.layer && o.h > 0.3 && (o.kind === 'monitorarm' ? Math.hypot(o.x - i.x, o.z - i.z) < 3 : over(o, i.x, i.z, 0.2) && o.y < i.y - 0.1 && o.y + o.h > i.y - 0.5)) ||
  r.counters.some((c) => c.layer === i.layer && c.high > i.y - 0.5 && c.low < i.y && inside(c.outline, i.x, i.z))
const behind = (i: Item, all: readonly Item[], r: Rooms) => [0.15, 0.4, 0.7].some((far) => {
  const [x, z] = turned(i.x, i.z, i.turn, [0, -i.d / 2 - far])
  return r.wall(i.layer, x, z) || all.some((o) => o.layer === i.layer && o.h > 5 && o.key !== i.key && !['drapes', 'plant', 'lamp', 'staircase'].includes(o.kind) && over(o, x, z))
})
/** Up to where somebody on a sofa looks. */
const EYES = 3.3
function onStand(i: Item, all: readonly Item[], r: Rooms, look?: number): Item {
  const floor = r.floorAt(i.layer, i.x, i.z) ?? i.y
  if (under(i, all, r)) return i
  if (i.y - floor > 1.2 && behind(i, all, r)) return i.kind === 'television' ? { ...i, as: { hung: true, done: true } } : i
  const middle = (i.kind === 'television' || i.h > 1.7 ? 0.42 + i.h : i.h) / 2
  const h = Math.max(0.7, Math.round((EYES - middle) * 20) / 20)
  const free = [-1, 1].every((k) => !r.wall(i.layer, ...turned(i.x, i.z, i.turn, [k * (i.w / 2 + 0.35), 0])))
  return { ...i, y: floor + h, as: { stand: { w: Math.max(i.w + (free ? 0.6 : 0), 1.8), d: Math.max(i.d, 1.4), h, ...(look && { look }) }, done: true } }
}
/** A screen, a keyboard and a mouse for a computer that has none, on its desk and in front of whoever sits there. */
function screenFor(pc: { id: string; layer: Floor; x: number; y: number; z: number; w: number; d: number; turn: number }, all: readonly Item[], r: Rooms): Item[] {
  if (all.some((o) => o.layer === pc.layer && SCREENS().includes(o.kind) && (o.kind !== 'monitor' || under(o, all, r)) && Math.hypot(o.x - pc.x, o.z - pc.z) < 5)) return []
  const far = (o: Item) => { const [u, v] = local(o, pc.x, pc.z); return Math.hypot(Math.max(0, Math.abs(u) - o.w / 2), Math.max(0, Math.abs(v) - o.d / 2)) }
  const desk = all.filter((o) => o.layer === pc.layer && DESKS().includes(o.kind) && o.h > 1.9 && o.h < 3.8 && o.w > 1.7 && far(o) < 1.6 && Math.abs(pc.y - o.y) < 4).sort((a, b) => far(a) - far(b) || DESKS().indexOf(a.kind) - DESKS().indexOf(b.kind))[0]
  if (!desk) return []
  const chair = all.filter((o) => o.layer === pc.layer && CHAIRS().includes(o.kind) && Math.hypot(o.x - desk.x, o.z - desk.z) < Math.max(desk.w, desk.d) / 2 + 3).sort((a, b) => CHAIRS().indexOf(a.kind) - CHAIRS().indexOf(b.kind) || Math.hypot(a.x - desk.x, a.z - desk.z) - Math.hypot(b.x - desk.x, b.z - desk.z))[0]
  const [cx, cz] = chair ? local(desk, chair.x, chair.z) : [0, desk.d]
  // which side of the desk somebody sits at: the way that the screen looks, from the front of the desk
  const side = Math.abs(cx) / desk.w > Math.abs(cz) / desk.d + 0.1 ? (cx > 0 ? 270 : 90) : cz >= 0 ? 0 : 180
  const seen = { x: desk.x, z: desk.z, turn: desk.turn + side }
  const [w, d] = side % 180 ? [desk.d, desk.w] : [desk.w, desk.d]
  const top = desk.y + desk.h
  const near = Math.min(d / 2, 1.2)
  const taken = [...all, ...r.gear.filter((g) => g.layer === desk.layer)].filter((o) => o !== desk && o.y < top + 1.4 && o.y + o.h > top + 0.05 && !CHAIRS().includes(o.kind)).map((o) => {
    const q = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Point[]).map(([a, b]) => local(seen, ...turned(o.x, o.z, o.turn, [(a * o.w) / 2, (b * o.d) / 2])))
    return [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))] as Rect
  })
  const free = (x: number, z: number, u: number, v: number) => !taken.some((t) => t[0] < x + u / 2 && t[2] > x - u / 2 && t[1] < z + v / 2 && t[3] > z - v / 2)
  const want = clamp(chair ? local(seen, chair.x, chair.z)[0] : 0, -w / 2 + 0.8, w / 2 - 0.8)
  const spots = (wide: number) => Array.from({ length: Math.max(0, Math.floor((w - wide) / 0.05)) + 1 }, (_, n) => -(w - wide) / 2 + n * 0.05).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))
  const back = near - 1.65 // of the middle of the screen, from the middle of the desk, for a desk that is deep enough
  const v = Math.max(-d / 2 + 0.36, back)
  let [wide, u]: [number, number | undefined] = [0, undefined]
  for (wide of [2.3, 1.9, 1.5]) if ((u = spots(wide).find((x) => free(x, v, wide + 0.06, 0.7))) !== undefined) break
  if (u === undefined) [wide, u] = [1.5, want]
  const put = (kind: string, x: number, z: number, [a, b, h]: [number, number, number]): Item => { const [p, q] = turned(seen.x, seen.z, seen.turn, [x, z]); return { key: `made.${kind} ${pc.id}`, layer: desk.layer, kind, x: p, y: top, z: q, turn: ((seen.turn % 360) + 360) % 360, w: a, d: b, h, as: { done: true } } }
  const front = Math.min(d / 2 - 0.35, v + 1)
  const mouse = [u + 1.05, u - 1.05].find((x) => Math.abs(x) < w / 2 - 0.15 && free(x, front, 0.25, 0.4))
  return [put('monitor', u, v, [wide, 0.7, 1.75]), ...(front - v > 0.6 ? [put('keyboard', u, front, [Math.min(1.4, wide), 0.45, 0.1]), ...(mouse === undefined ? [] : [put('mouse', mouse, front, [0.22, 0.36, 0.13])])] : [])]
}

/** Everything in a home the way it stands there. Doing it twice changes nothing. */
export function settled(items: readonly Item[], plan: Plan): Item[] {
  const r = rooms(plan)
  const style = plan.house.colors?.style
  const pcs = [...r.gear.filter((g) => g.kind === 'computer' && g.w <= g.d), ...items.filter((i) => i.kind === 'computer' && i.w <= i.d).map((i) => ({ ...i, id: i.key }))]
  const out = pcs.reduce((all, pc) => [...all, ...screenFor(pc, all, r)], [...items])
  const sinks = new Map<string, Item>()
  const spouts = new Map<string, Item>()
  for (const i of out) if (i.kind === 'sink') {
    const now = i.as?.done ? i : hang(i, out, r)
    const f = faucetOf(now, out)
    sinks.set(i.key, { ...now, as: { ...(f && { tap: false as const }), done: true } })
    if (f && !spouts.has(f.key)) spouts.set(f.key, f.as?.done ? f : reach(f, now))
  }
  return out.map((i): Item => {
    if (i.kind === 'sink') return sinks.get(i.key)!
    if (i.kind === 'faucet') return spouts.get(i.key) ?? i
    if (i.kind === 'television' || i.kind === 'monitor') return i.as?.done ? i : onStand(i, out, r, style)
    if (!HOSTS().includes(i.kind) || !sinks.size) return i
    const holes = [...sinks.values()].filter((s) => s.h < 1.5 && s.layer === i.layer && Math.abs(s.y - i.y - i.h) < 0.1 && over(i, s.x, s.z)).map((s): Rect => {
      const q = ([[-1, -1], [1, 1]] as Point[]).map(([a, b]) => local(i, ...turned(s.x, s.z, s.turn, [a * (s.w / 2 - 0.06), b * (s.d / 2 - 0.06)])))
      return [Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1])]
    })
    return holes.length ? { ...i, as: { holes } } : i
  })
}

// ---------- in the Editor ----------
/** What somebody puts a television on, or a clock. */
const TOPS = () => ['tvstand', 'dresser', 'nightstand', 'sidetable', 'sideboard', 'console', 'coffee', 'table', 'desk', 'darkdesk', 'cabinet', 'toolchest', 'standdesk', 'worktable', 'garagedesk', 'sofatable', 'windowseat', 'ottoman', 'bench', 'hallstand']
/** The wall closest to a spot, and which way something with its back to it faces. */
function wallNear(i: Item, r: Rooms, far: number): Item | null {
  for (let off = 0; off <= far; off += 0.1) for (const turn of [i.turn, 0, 90, 180, 270]) {
    const [x, z] = turned(i.x, i.z, turn, [0, -i.d / 2 - off])
    if (r.wall(i.layer, x, z)) { const [u, v] = turned(i.x, i.z, turn, [0, 0.03 - off]); return { ...i, x: Math.round(u * 1000) / 1000, z: Math.round(v * 1000) / 1000, turn: ((turn % 360) + 360) % 360 } }
  }
  return null
}
/** Where something goes if it is let go of here: a sink into a worktop or against a wall, a screen onto what is under it. */
export function land<I extends Item>(i: I, all: readonly Item[], plan: Plan): I {
  const r = rooms(plan)
  const floor = r.floorAt(i.layer, i.x, i.z)
  if (floor === undefined) return i
  if (i.kind === 'sink') {
    const tall = i.h < 1.5 ? 0 : i.h
    let best: { far: number; to: I } | null = null
    for (const o of all) if (o.key !== i.key && o.layer === i.layer && HOSTS().includes(o.kind) && o.w > i.w + 0.2 && Math.abs(o.y - floor) < 0.5) {
      const [u, v] = local(o, i.x, i.z)
      const far = Math.hypot(Math.max(0, Math.abs(u) - o.w / 2), Math.max(0, Math.abs(v) - o.d / 2))
      if (far > 0.9 || (best && best.far <= far)) continue
      const [x, z] = turned(o.x, o.z, o.turn, [clamp(u, -o.w / 2 + i.w / 2 + 0.1, o.w / 2 - i.w / 2 - 0.1), (o.d - i.d) / 2])
      best = { far, to: { ...i, x, z, turn: o.turn, y: tall ? o.y + o.h - tall : o.y + o.h } }
    }
    if (best) return best.to
    if (r.counters.some((c) => c.layer === i.layer && inside(c.outline, i.x, i.z))) return { ...i, y: floor }
  }
  if (i.kind === 'sink' || i.kind === 'laundrysink' || i.kind === 'vanity') return { ...(wallNear(i, r, 1.6) ?? i), y: floor } as I
  if (['television', 'monitor', 'smartclock', 'router'].includes(i.kind)) {
    const on = all.filter((o) => o.key !== i.key && o.layer === i.layer && TOPS().includes(o.kind) && o.h < 4 && over(o, i.x, i.z)).sort((a, b) => b.y + b.h - a.y - a.h)[0]
    if (on) return { ...i, y: on.y + on.h }
    if (r.counters.some((c) => c.layer === i.layer && inside(c.outline, i.x, i.z))) return i
    return i.y - floor > 1.2 && (behind(i, all, r) || under(i, all, r)) ? i : { ...i, y: floor }
  }
  return i
}
/** Why a sink makes no sense where it is, in a few words, or null. */
export function dry(i: Item, all: readonly Item[], plan: Plan): string | null {
  if (!['sink', 'laundrysink', 'vanity'].includes(i.kind)) return null
  const r = rooms(plan)
  const host = i.kind === 'sink' ? hostOf(i, all, r) : null
  if (host?.thing && i.w > host.thing.w) return 'Too wide for that worktop'
  if (!host && i.h < 1.5) return 'It needs a worktop to hang in'
  if (!host && !behind(i, all, r)) return 'A sink goes into a worktop, or against a wall'
  const base = r.floorAt(i.layer, i.x, i.z) ?? i.y
  const s = host ? hang(i, all, r) : i
  // somebody has to stand there; in a bathroom there is less room for that
  const spots = [-0.4, 0, 0.4].flatMap((u) => (i.kind === 'vanity' ? [0.5, 1] : [0.5, 1.1, 1.7]).map((v) => turned(s.x, s.z, s.turn, [u, s.d / 2 + v])))
  if (spots.some(([x, z]) => r.wall(i.layer, x, z) || all.some((o) => o.key !== i.key && o.layer === i.layer && o.h > 1 && o.y < base + 3 && !['chair', 'stool', 'greenchair', 'redchair'].includes(o.kind) && over(o, x, z)))) return 'Nobody could stand in front of it'
  if (r.gaps.some((g) => g.layer === i.layer && over(i, ...g.at, 1))) return 'In the way of a door'
  return null
}
/** Whether water comes out of it, and lands in a basin: for the tests. */
export const pours = (i: Item) => { const [b, t] = [basinOf(i), tapOf(i)]; return t[0] > b.x[0] && t[0] < b.x[1] && t[2] > b.z[0] && t[2] < b.z[1] && t[1] > b.floor }
