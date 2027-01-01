/**
 * Where the light of the lamps in a house gets to: through doorways and windows, but not through walls. It is worked out once for each
 * lamp, seen from above and one floor at a time, so any number of them can be lit for nothing; scene/light/lamplight.ts puts it on things.
 */
import { type House, inside } from './house'
import type { Floor, Point } from './plan'

const PAGES: Floor[] = ['base', 'main', 'up']

/** The map of it: feet from left to right and from back to front, in house coordinates, and how many squares that is. */
export const FIELD = { x: -36, z: -26, wide: 104, cells: 208 }
const CELL = FIELD.wide / FIELD.cells
export type Lamp = {
  id: string
  floor: Floor
  /** Its bulbs, as seen from above, and how high they are. */
  spots: Point[]
  y: number
  /** 1 lights a room of usual size. */
  power: number
  /** What it is switched off by, if that isn't its own name. */
  outside?: boolean
}
/** What gets in the way of light on a floor, and how much of it comes through. */
export type Barrier = [x1: number, z1: number, x2: number, z2: number, through: number]
export type Shine = { floor: Floor; /** The corner of the squares it reaches, and how many that is each way. */ at: Point; size: Point; /** For each: how bright, and where it comes from: feet to the right, feet to the front, height. */ light: Float32Array }

const GLASS = 0.5
/** The barriers on a floor, with doors and garage doors as they stand. */
export function barriers(house: House, floor: Floor, open: (id: string) => boolean): Barrier[] {
  const out: Barrier[] = []
  const { walls, diag, solids } = house.FLOOR_PLANS[floor]
  // and the ones that stand by themselves, unless one looks over them
  for (const [q, low, high, kind] of solids) if (kind === 'wall' && high - low > 6) q.forEach(([x, z], i) => out.push([x, z, ...q[(i + 1) % q.length], 0]))
  for (const [x1, z1, x2, z2, gaps, windows] of walls) {
    const flat = z1 === z2
    const put = (a: number, b: number, through: number) => {
      if (b - a > 0.02) out.push(flat ? [a, z1, b, z1, through] : [x1, a, x1, b, through])
    }
    const holes = [...gaps.map(([p, q]) => [p, q, 1]), ...windows.map(([p, q]) => [p, q, GLASS])].sort((p, q) => p[0] - q[0])
    let u = flat ? x1 : z1
    for (const [p, q, through] of holes) {
      put(u, p, 0)
      if (through < 1) put(p, q, through)
      u = q
    }
    put(u, flat ? x2 : z2, 0)
  }
  for (const [x1, z1, x2, z2, g0, g1] of diag) {
    const long = Math.hypot(x2 - x1, z2 - z1)
    const on = (d: number): Point => [x1 + ((x2 - x1) * d) / long, z1 + ((z2 - z1) * d) / long]
    if (g0 > 0.02) out.push([...on(0), ...on(g0), 0])
    if (long - g1 > 0.02) out.push([...on(g1), ...on(long), 0])
  }
  for (const d of house.DOORS) {
    if (d.layer !== floor || open(d.id)) continue
    const a = (d.closed * Math.PI) / 180
    out.push([d.x, d.z, d.x + Math.cos(a) * d.width, d.z + Math.sin(a) * d.width, 0])
  }
  for (const d of house.DEVICES) if (d.span && d.floor === floor && !open(d.id)) out.push([d.span[0], d.span[1], d.span[2], d.span[3], 0])
  return out
}
/** How much of the light at one spot gets to another. */
export function clear(barriers: Barrier[], ax: number, az: number, bx: number, bz: number) {
  let left = 1
  const [dx, dz] = [bx - ax, bz - az]
  for (const [x1, z1, x2, z2, through] of barriers) {
    const [ex, ez] = [x2 - x1, z2 - z1]
    const cross = dx * ez - dz * ex
    if (Math.abs(cross) < 1e-9) continue
    const t = ((x1 - ax) * ez - (z1 - az) * ex) / cross
    if (t <= 0 || t >= 1) continue
    const u = ((x1 - ax) * dz - (z1 - az) * dx) / cross
    if (u < 0 || u > 1) continue
    left *= through
    if (!left) return 0
  }
  return left
}
export const REACH = 30
/** Steps to the squares around one, and how far those are. */
const STEPS = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]] as const
/** How far it is from a spot to every square without going through a wall, in halves of a square: walls throw light back, so there is some around every corner. */
function around(walls: Barrier[], [sx, sz]: Point, [i0, k0]: Point, [wide, deep]: Point): Uint16Array {
  const far = new Uint16Array(wide * deep).fill(65535)
  for (const [x1, z1, x2, z2] of walls) {
    const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / (CELL / 2)) + 1
    for (let q = 0; q <= n; q++) {
      const [i, k] = [Math.floor((x1 + ((x2 - x1) * q) / n - FIELD.x) / CELL) - i0, Math.floor((z1 + ((z2 - z1) * q) / n - FIELD.z) / CELL) - k0]
      if (i >= 0 && k >= 0 && i < wide && k < deep) far[k * wide + i] = 0 // none gets in here
    }
  }
  const start = (Math.floor((sz - FIELD.z) / CELL) - k0) * wide + Math.floor((sx - FIELD.x) / CELL) - i0
  // from ring to ring outwards
  const most = (REACH / CELL) * 2
  const rings: number[][] = Array.from({ length: most + 4 }, () => [])
  rings[0].push(start)
  far[start] = 0
  const done = new Uint8Array(far.length)
  for (let r = 0; r <= most; r++)
    for (const at of rings[r]) {
      if (done[at]) continue
      done[at] = 1
      const [i, k] = [at % wide, Math.floor(at / wide)]
      for (const [a, b, long] of STEPS) {
        if (i + a < 0 || k + b < 0 || i + a >= wide || k + b >= deep) continue
        const next = at + a + b * wide
        if (r + long >= far[next]) continue
        far[next] = r + long
        rings[r + long]?.push(next)
      }
    }
  for (let at = 0; at < far.length; at++) if (!done[at]) far[at] = 65535
  return far
}
/** Where the light of one lamp gets to on one floor. */
export function shineOf(lamp: Lamp, floor: Floor, walls: Barrier[], ground: (x: number, z: number) => number): Shine {
  const [xs, zs] = [lamp.spots.map((s) => s[0]), lamp.spots.map((s) => s[1])]
  const cell = (v: number, from: number) => Math.max(0, Math.min(FIELD.cells, Math.floor((v - from) / CELL)))
  const [i0, i1, k0, k1] = [cell(Math.min(...xs) - REACH, FIELD.x), cell(Math.max(...xs) + REACH, FIELD.x), cell(Math.min(...zs) - REACH, FIELD.z), cell(Math.max(...zs) + REACH, FIELD.z)]
  const [wide, deep] = [i1 - i0, k1 - k0]
  const light = new Float32Array(wide * deep * 4)
  // only what is close enough to matter
  const share = lamp.power / lamp.spots.length ** 0.75
  // once for all of them: from the middle one
  const middle = lamp.spots[Math.floor(lamp.spots.length / 2)]
  const back = around(walls, middle, [i0, k0], [wide, deep])
  for (let at = 0; at < back.length; at++) {
    if (back[at] === 65535) continue
    const d = (back[at] * CELL) / 2
    const bright = (lamp.power * 0.3 * Math.max(0, 1 - d / REACH)) / (1 + (d / 11) ** 2)
    const [x, z] = [FIELD.x + (i0 + (at % wide) + 0.5) * CELL, FIELD.z + (k0 + Math.floor(at / wide) + 0.5) * CELL]
    light[at * 4] += bright
    light[at * 4 + 1] += bright * (middle[0] - x)
    light[at * 4 + 2] += bright * (middle[1] - z)
    light[at * 4 + 3] += bright * lamp.y
  }
  for (const [sx, sz] of lamp.spots) {
    for (let k = 0; k < deep; k++) {
      const z = FIELD.z + (k0 + k + 0.5) * CELL
      if (Math.abs(z - sz) > REACH) continue
      for (let i = 0; i < wide; i++) {
        const x = FIELD.x + (i0 + i + 0.5) * CELL
        const d = (x - sx) ** 2 + (z - sz) ** 2
        if (d > REACH * REACH) continue
        const through = clear(walls, sx, sz, x, z)
        if (!through) continue
        const h = Math.max(3, Math.min(14, lamp.y - ground(x, z)))
        const end = 1 - d / (REACH * REACH)
        const bright = (share * through * end * end * 110) / (64 + d + h * h * 0.5)
        const at = (k * wide + i) * 4
        light[at] += bright
        light[at + 1] += bright * (sx - x)
        light[at + 2] += bright * (sz - z)
        light[at + 3] += bright * lamp.y
      }
    }
  }
  // soft at the edges, but not across a wall, where there is none at all
  const soft = new Float32Array(light.length)
  for (let k = 1; k < deep - 1; k++)
    for (let i = 1; i < wide - 1; i++) {
      const at = (k * wide + i) * 4
      if (!light[at] || back[at / 4] === 65535) { soft.set(light.subarray(at, at + 4), at); continue }
      let n = 0
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const o = at + (b * wide + a) * 4
        if (!light[o]) continue
        const w = a && b ? 1 : a || b ? 2 : 3
        n += w
        for (let c = 0; c < 4; c++) soft[at + c] += light[o + c] * w
      }
      for (let c = 0; c < 4; c++) soft[at + c] /= n
    }
  return { floor, at: [i0, k0], size: [wide, deep], light: soft }
}

export type Heights = {
  /** For each square: how high the floor upstairs is, the main floor, what is over all of it, and whether that is indoors. A great height where there is none to speak of. */
  levels: Float32Array
  /** The floor one stands on there. */
  ground: (floor: Floor) => (x: number, z: number) => number
  /** Where one looks up past the main floor into the hall upstairs or the roof. */
  open: (x: number, z: number) => boolean
}
const NONE = 99
export function heightsOf(house: House): Heights {
  const { zone, ZONES, FLIGHTS, WELLS } = house
  // most squares are out in the yard, and this is asked for sixty thousand of them: a look at the box around each zone saves nearly all of it
  const boxes = ZONES.map((q) => { const [xs, zs] = [0, 1].map((k) => q.outline.map((p) => p[k])); return { q, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) } })
  const over_ = [...ZONES.map((q) => q.outline), ...FLIGHTS.map((f) => f.area)].flat()
  const [x0, x1, z0, z1] = [Math.min(...over_.map((p) => p[0])), Math.max(...over_.map((p) => p[0])), Math.min(...over_.map((p) => p[1])), Math.max(...over_.map((p) => p[1]))]
  const here = (floor: Floor, x: number, z: number) => { for (const b of boxes) if (b.q.layer === floor && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inside(b.q.outline, x, z)) return b.q }
  const within = (q: Point[], x: number, z: number) => {
    let odd = false
    q.forEach(([a, b], i) => {
      const [c, d] = q[(i + 1) % q.length]
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
    })
    return odd
  }
  const [stairs, flights] = [FLIGHTS.filter((f) => f.layer === 'main'), FLIGHTS.filter((f) => f.layer === 'up')]
  const open = (x: number, z: number) => !here('up', x, z) && !flights.some((f) => within(f.area, x, z)) && (!!here('main', x, z) || stairs.some((f) => within(f.area, x, z)))
  const up = (x: number, z: number) => {
    const flight = flights.find((f) => within(f.area, x, z))
    // where a room is open to the roof, what is over the closets and the doors goes with upstairs
    return flight ? Math.min(flight.a, flight.b) - 0.6 : (here('up', x, z)?.y ?? (open(x, z) ? (here('main', x, z)?.ceiling ?? 13) + 0.4 : NONE)) - 0.6
  }
  const main = (x: number, z: number) => {
    // under a bay window there is only the air outside
    if (!here('base', x, z)) return (here('main', x, z)?.y ?? -NONE) - 0.6
    const well = WELLS.find((w) => within(w.outline, x, z))
    const flight = stairs.find((f) => within(f.area, x, z))
    // a sloped ceiling counts from its highest spot in the square, or the light from above would show in steps along it
    return well ? Math.max(...[-1, 1].flatMap((i) => [-1, 1].map((k) => well.height(x + (i * CELL) / 2, z + (k * CELL) / 2)))) + 0.05 : (here('main', x, z)?.y ?? (flight ? Math.min(flight.a, flight.b) : -NONE)) - 0.6
  }
  const levels = new Float32Array(FIELD.cells * FIELD.cells * 4)
  for (let k = 0; k < FIELD.cells; k++)
    for (let i = 0; i < FIELD.cells; i++) {
      const [x, z] = [FIELD.x + (i + 0.5) * CELL, FIELD.z + (k + 0.5) * CELL]
      if (x < x0 || x > x1 || z < z0 || z > z1) { levels.set([NONE - 0.6, -NONE - 0.6, NONE, 0], (k * FIELD.cells + i) * 4); continue }
      const over = here('up', x, z)?.ceiling ?? here('main', x, z)?.ceiling ?? NONE
      const indoors = !!(here('up', x, z) ?? here('main', x, z) ?? here('base', x, z))
      levels.set([up(x, z), main(x, z), over, +indoors], (k * FIELD.cells + i) * 4)
    }
  return {
    levels,
    ground: (floor) => (x, z) => zone(floor, x, z)?.y ?? (floor === 'main' ? 0 : floor === 'up' ? (zone('main', x, z)?.y ?? 0) : house.LEVEL.basement),
    open,
  }
}
/** Everywhere a lamp can be seen: on its own floor, and from the hall upstairs if it hangs high in a room that is open to it. */
export function shinesOf(house: House, heights: Heights, lamp: Lamp, open: (id: string) => boolean): Shine[] {
  const out = [shineOf(lamp, lamp.floor, barriers(house, lamp.floor, open), heights.ground(lamp.floor))]
  const [x, z] = lamp.spots[0]
  if (lamp.floor === 'main' && lamp.y > 11 && heights.open(x, z)) out.push(shineOf(lamp, 'up', barriers(house, 'up', open), heights.ground('up')))
  if (lamp.floor === 'up') {
    // and what is lit upstairs falls down into the room below
    const down = shineOf(lamp, 'main', barriers(house, 'up', open), heights.ground('up'))
    const [wide, deep] = down.size
    let any = false
    for (let k = 0; k < deep; k++)
      for (let i = 0; i < wide; i++) {
        const at = (k * wide + i) * 4
        if (heights.open(FIELD.x + (down.at[0] + i + 0.5) * CELL, FIELD.z + (down.at[1] + k + 0.5) * CELL)) any ||= down.light[at] > 0
        else down.light.fill(0, at, at + 4)
      }
    if (any) out.push(down)
  }
  return out
}
/** Adds up what is lit, in the layout of the texture: a picture of the light for each floor, then one of where it comes from. */
export function gather(shines: { shine: Shine; color: readonly [number, number, number] }[], into: Float32Array) {
  into.fill(0, 0, FIELD.cells * FIELD.cells * 4 * 6)
  for (const s of shines) add(s, into)
  for (let p = 3; p < 6; p++) mean(into, p)
  return into
}
export function add({ shine, color }: { shine: Shine; color: readonly [number, number, number] }, into: Float32Array) {
    const page = FIELD.cells * FIELD.cells * 4
    const f = PAGES.indexOf(shine.floor)
    const [wide, deep] = shine.size
    for (let k = 0; k < deep; k++)
      for (let i = 0; i < wide; i++) {
        const from = (k * wide + i) * 4
        const bright = shine.light[from]
        if (!bright) continue
        const at = ((shine.at[1] + k) * FIELD.cells + shine.at[0] + i) * 4
        const [a, b] = [page * f + at, page * (f + 3) + at]
        into[a] += bright * color[0]
        into[a + 1] += bright * color[1]
        into[a + 2] += bright * color[2]
        into[a + 3] += bright
        const strong = Math.max(...color)
        for (let n = 0; n < 3; n++) into[b + n] += shine.light[from + 1 + n] * strong
        into[b + 3] += bright * strong
      }
}
/** On one of the last three pages: the mean of all the ways the light comes from. */
export function mean(into: Float32Array, p: number) {
  const page = FIELD.cells * FIELD.cells * 4
  for (let at = page * p; at < page * (p + 1); at += 4) {
    const all = into[at + 3]
    if (all) for (let n = 0; n < 3; n++) into[at + n] /= all
  }
}
