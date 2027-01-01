/**
 * The house as solids, with no drawing library in sight: the 3D view renders these and the walk collides with them.
 * Feet. x and z are the plan, y is up, and 0 is the ground. Nothing is measured here: footprints, levels, windows, roofs and
 * furniture all come out of the home's file (docs/homes.md). To correct a house, correct its file.
 */
import { doorNames } from './doornames'
import { type FenceLook, FENCES, grown, lookOf, stretches, swings } from './fencing'
import { settled } from './settle'
import { known, type Part, parts, SIZES } from './furniture'
import { type Device, type Floor, FLOORS, HOME_PLAN, isWorktop, type Layer, type Plan, type Plane, type Point } from './plan'
import { wired } from './switches'
import { drives } from '../things/vehicles'

export type Height = (x: number, z: number) => number
/** Something upright, on any footprint. art: the drawing that lies on top of it. pane: glass without a window frame. ends: for a wall, whether it stops at each end or carries on past an opening. */
export type Block = { /** Of a fence or a hedge that somebody drew. */ fence?: FenceLook; layer: Layer; kind: string; outline: Point[]; low: number; high: number; art?: Layer; device?: string; ends?: [boolean, boolean]; /** What it is made of or painted like, if that isn't as usual for its kind. */ tone?: string; pane?: boolean; /** Drawn some other way. */ hidden?: boolean; /** Where the leaf of a door stands once it is open. */ leaf?: Point[]; /** Part of the plan's furniture, which a layout may have elsewhere. */ movable?: boolean; /** For a railing on stairs: how much higher its far end is. */ climb?: number }
/** Something level or sloping to stand on. */
export type Surface = { layer: Layer; outline: Point[]; height: Height; art?: Layer }
export type Zone = { layer: Floor; outline: Point[]; y: number; ceiling: number; /** Where the ceiling is; the rest is open. */ under: Point[] }

const BELOW = 1 // floors are a foot thick
export const SLAB = 0.33 // but not those on the ground
/** A roof that stands on posts of its own: it stays where it is, and the walls beside it as high as they are. */
const onPosts = (name: string) => name.startsWith('porch')

export const rect = (x: number, z: number, w: number, d: number): Point[] => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]]
/** A bar of some thickness around a line. */
export function along([ax, az]: Point, [bx, bz]: Point, half: number): Point[] {
  const length = Math.hypot(bx - ax, bz - az) || 1
  const [x, z] = [(-(bz - az) / length) * half, ((bx - ax) / length) * half]
  return [[ax + x, az + z], [bx + x, bz + z], [bx - x, bz - z], [ax - x, az - z]]
}
export function inside(outline: Point[], x: number, z: number) {
  let odd = false
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [x1, z1] = outline[i]
    const [x2, z2] = outline[j]
    if (z1 > z !== z2 > z && x < ((x2 - x1) * (z - z1)) / (z2 - z1) + x1) odd = !odd
  }
  return odd
}

/** From beside and in front of the middle of something, to the plan. */
export function turned(x: number, z: number, degrees: number, [u, v]: Point): Point {
  const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
  return [x + u * c - v * s, z + u * s + v * c]
}
/** Something on a hinge. */
export type Hung = { id: string; layer: Layer; name: string; x: number; z: number; width: number; closed: number; open: number; y: number; high: number; shut: boolean; jammed?: boolean; gate?: boolean; /** The braced door of a shed. */ barn?: boolean; /** Of a gate in a fence that somebody drew. */ look?: FenceLook; /** One that slides instead: how far, along the way it lies. */ slide?: number }
export const footprint = ({ x, z }: Part): Point[] => rect(x[0], z[0], x[1] - x[0], z[1] - z[0])

/** Whether what stands here is a shed: the end of its roof is made of the same as its walls, and not of what the house is. */
export const onShed = (blocks: Block[], x: number, z: number) => blocks.some((b) => b.kind === 'siding' && [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([u, v]) => inside(b.outline, x + u, z + v)))
const plane = ([a, b, c]: Plane): Height => (x, z) => a + b * x + c * z

/**
 * Raises a house from its blueprint. The same for any house: whatever is particular to one belongs in its blueprint.
 * own: goes before the ids of its doors and devices, so that two houses never share one.
 */
export function raise(plan: Plan, own = '') {
  const { site: SITE, house: HOUSE, floors: FLOOR_PLANS } = plan
  const LEVEL = HOUSE.levels
  const PIT = HOUSE.basement // the ground is open here
  const DEVICES: Device[] = FLOORS.flatMap((floor) => wired(plan, floor).map((d) => ({ ...d, id: own + d.id, group: d.group && own + d.group, floor })))
  const ZONES: Zone[] = FLOORS.flatMap((layer) => HOUSE.zones[layer].map(([outline, y, ceiling, under = outline]) => ({ layer, outline, y, ceiling, under })))
  const boxes = ZONES.map((q) => [Math.min(...q.outline.map((p) => p[0])), Math.max(...q.outline.map((p) => p[0])), Math.min(...q.outline.map((p) => p[1])), Math.max(...q.outline.map((p) => p[1]))])
  const zone = (floor: Floor, x: number, z: number) => ZONES.find((q, i) => { const [x0, x1, z0, z1] = boxes[i]; return q.layer === floor && x >= x0 && x <= x1 && z >= z0 && z <= z1 && inside(q.outline, x, z) })

  /** Indoor stairs, with the height along them. */
  const FLIGHTS = HOUSE.flights.map(([layer, area, from, low, to, high, steps, way]) => {
    const [a, b] = [LEVEL[low], LEVEL[high]]
    const height: Height = (x, z) => a + (((way ? z : x) - from) / (to - from)) * (b - a)
    return { layer, area, height, from, to, steps, a, b, way }
  })
  const UP = FLIGHTS.filter((f) => f.layer === 'main' && f.b > f.a) // to the bedrooms
  /** Where one flight runs under another: open from floor to floor, up to the underside of the upper one. */
  const WELLS = HOUSE.wells.map(([outline, p]) => ({ outline, height: plane(p) }))
  const well = (x: number, z: number) => WELLS.find((w) => inside(w.outline, x, z))
  /** Every step of those, down to the floor where there is one close under it. */
  const TREADS = FLIGHTS.flatMap((f) => {
    const [xs, zs] = [f.area.map((p) => p[0]), f.area.map((p) => p[1])]
    const [x0, z0] = [Math.min(...xs), Math.min(...zs)]
    const [x1, z1] = [Math.max(...xs), Math.max(...zs)]
    const width = (f.way ? z1 - z0 : x1 - x0) / f.steps
    return Array.from({ length: f.steps }, (_, i) => {
      const [x, z] = f.way ? [x0, z0 + i * width] : [x0 + i * width, z0]
      const mid: Point = f.way ? [(x0 + x1) / 2, z + width / 2] : [x + width / 2, (z0 + z1) / 2]
      const high = f.height(...mid)
      const thin = high - Math.abs(f.b - f.a) / f.steps - 0.02 // each one reaches down to the next
      const floor = zone(f.layer, ...mid)?.y
      const low = floor !== undefined && floor < thin && high - floor < 3 && ![0.02, 0.5, 0.98].some((k) => (f.way ? well(x1 - 0.05, z + width * k) : well(x + width * k, z1 - 0.05))) ? floor : thin
      return { layer: f.layer, art: UP.includes(f) ? ('up' as const) : f.layer, outline: f.way ? rect(x0, z, x1 - x0, width) : rect(x, z0, width, z1 - z0), low, high } // the main floor's drawing cuts that flight short
    })
  }).concat((HOUSE.wider ?? []).map(([layer, outline, low, high]) => ({ layer, art: layer === 'main' ? ('up' as const) : layer, outline, low, high })))

  /** The furniture on the plan, with its parts turned into place. How it stands in a layout is up to layout.ts. */
  const THINGS = settled(FLOORS.flatMap((layer) => FLOOR_PLANS[layer].things.map(([kind, x, z, w, d, turn, y, h], n) => ({ key: `${layer} ${n}`, layer, kind, x, y, z, w, d, h, turn }))), plan).map(({ layer, kind, x, y, z, w, d, h, turn, as }) => ({ layer, kind, x, y, z, turn, parts: parts(kind, w, h, d, 0, undefined, as) }))
  const UNKNOWN = THINGS.filter((t) => !known(t.kind)).map((t) => t.kind)

  /** Doors on hinges. Their names in the file double as ids, as `door.` and the name; what they are called when one aims at them may be another. */
  const CALLED = doorNames(plan)
  const HUNG: Hung[] = FLOORS.flatMap((layer) => FLOOR_PLANS[layer].doors.map(([name, x, z, width, closed, open, y, shut, jammed]) => ({ id: `${own}door.${name}`, layer, name: CALLED.get(name) ?? name, x, z, width, closed, open, y, high: HOUSE.door - 0.05, shut: shut || !!jammed, ...(jammed && { jammed }) })))

  /** Glass down to the floor that one can walk through is a sliding door. */
  const sliding = (sill: number, head: number) => sill === 0 && head > 6
  const late = HOUSE.slider === 'end'
  const SLIDERS: Hung[] = FLOORS.flatMap((layer) =>
    FLOOR_PLANS[layer].walls.flatMap(([x1, z1, , z2, , windows]) =>
      windows.filter(([, , sill = HOUSE.sill, head = HOUSE.head]) => sliding(sill, head)).map(([p, q, , head = HOUSE.head]): Hung => {
        const flat = z1 === z2
        const mid = (p + q) / 2
        const [x, z] = flat ? [late ? mid : p, z1] : [x1, late ? mid : p]
        const y = Math.max(...[-0.6, 0.6].map((o) => (flat ? zone(layer, mid, z1 + o) : zone(layer, x1 + o, mid))?.y ?? -Infinity))
        const name = 'Sliding door'
        return { id: `${own}door.${name} ${layer} ${Math.round(p)}`, layer, name, x, z, width: (q - p) / 2, closed: flat ? 0 : 90, open: flat ? 0 : 90, y: Number.isFinite(y) ? y : 0, high: head - 0.05, shut: true, slide: ((late ? -1 : 1) * (q - p)) / 2 }
      }),
    ).concat((FLOOR_PLANS[layer].free ?? []).flatMap(([x1, z1, x2, z2, , windows]) =>
      windows.filter(([, , sill = HOUSE.sill, head = HOUSE.head]) => sliding(sill, head)).map(([p, q, , head = HOUSE.head]): Hung => {
        const long = Math.hypot(x2 - x1, z2 - z1)
        const [u, v] = [(x2 - x1) / long, (z2 - z1) / long]
        const [m, w] = [late ? (p + q) / 2 : p, (q - p) / 2]
        const y = Math.max(...[-0.6, 0.6].map((o) => zone(layer, x1 + u * (p + w) - v * o, z1 + v * (p + w) + u * o)?.y ?? -Infinity))
        const turn = (Math.atan2(v, u) * 180) / Math.PI
        const [x, z] = [x1 + u * m, z1 + v * m]
        return { id: `${own}door.Sliding door ${layer} ${Math.round(x)} ${Math.round(z)}`, layer, name: 'Sliding door', x, z, width: w, closed: turn, open: turn, y: Number.isFinite(y) ? y : 0, high: head - 0.05, shut: true, slide: late ? -w : w }
      }),
    )),
  )

  /** For a wall with no room on either side: the lowest floor of its storey and the highest ceiling. */
  const ELSE = Object.fromEntries(FLOORS.map((k) => { const own = ZONES.filter((q) => q.layer === k); return [k, [Math.min(...own.map((q) => q.y)), Math.max(...own.map((q) => q.ceiling))]] })) as Record<Floor, [number, number]>
  function walls(floor: Floor): Block[] {
    const out: Block[] = []
    let cap = Infinity // for a wall that is only so high
    const add = (a: Point, b: Point, half: number, ends: [boolean, boolean], sill?: number, head?: number, hidden = false) => {
      const length = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (length < 0.03) return
      const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const [nx, nz] = [(-(b[1] - a[1]) / length) * 0.6, ((b[0] - a[0]) / length) * 0.6]
      const sides: Point[] = [[mid[0] + nx, mid[1] + nz], [mid[0] - nx, mid[1] - nz]]
      const found = sides.map(([x, z]) => zone(floor, x, z)).filter((q) => q !== undefined)
      const level = found.length ? Math.min(...found.map((q) => q.y)) : ELSE[floor][0]
      let high = found.length ? Math.max(...found.map((q) => q.ceiling)) : ELSE[floor][1]
      let low = level
      // beside stairs a wall goes on down to the foot of them
      if (floor !== 'base') for (const f of FLIGHTS) if (f.layer === floor && sides.some(([x, z]) => inside(f.area, x, z))) low = Math.min(low, f.a - BELOW, f.b - BELOW)
      if (floor === 'main') {
        if (found.length < 2 && found[0]) low = Math.min(low, sides.some(([x, z]) => zone('base', x, z)) ? level - BELOW : 0) // outside walls start at the foundation
        else if (level < 1) low = Math.min(low, level - SLAB)
        high = Math.min(high, ...sides.flatMap(([x, z]) => (zone('up', x, z)?.y ?? Infinity) - BELOW))
        // an outside wall goes up beside them, not under them
        const outer = found.length < 2 && sides.some(([x, z]) => !zone('main', x, z) && !UP.some((f) => inside(f.area, x, z)))
        if (!outer) for (const f of UP) high = Math.min(high, ...[a, b, mid].filter(([x, z]) => inside(f.area, x, z)).map((p) => f.height(...p) - 0.8)) // the walls under the stairs
        const open = well(...mid)
        // and those over the stairs to the basement stay clear of its ceiling with their whole thickness
        if (open) low = Math.max(...along(a, b, half).map((p) => open.height(...p))) + 0.06
      }
      if (floor === 'up') {
        const below = Math.min(...sides.map(([x, z]) => zone('main', x, z)?.ceiling ?? 99)) // 99: over stairs, which have none
        if (found.length < 2 || found[0].y !== found[1].y) low = below < 99 ? below : Math.min(low, level - BELOW) // starts on the wall below it
      }
      if (floor === 'base') {
        high = Math.min(high, ...sides.map(([x, z]) => zone('main', x, z)?.y ?? Infinity).map((y) => y - (y < 1 ? SLAB : BELOW))) // up to the floor over it
        for (const [where, top] of HOUSE.lowered) if (inside(where, ...mid)) high = Math.min(high, top)
      }
      high = Math.min(high, level + cap)
      const put = (kind: string, from: number, to: number, thin = 1) => {
        if (to - from > 0.02) out.push({ layer: floor, kind, outline: along(a, b, half * thin), low: from, high: to, ends, hidden: kind === 'glass' && hidden })
      }
      if (sill === undefined || head === undefined) return put('wall', low, high)
      put(sill ? 'wall' : 'sill', low, level + sill - (sill ? 0 : 0.02)) // under a door it stays just below the floors, which meet there
      if (!sill) put('opening', level, Math.min(high, level + head))
      if (sill > 0) put('glass', level + sill, Math.min(high, level + head), 0.5)
      put('wall', level + head, high)
    }
    for (const [x1, z1, x2, z2, gaps, windows, thickness] of FLOOR_PLANS[floor].walls) {
      const flat = z1 === z2
      const half = thickness / 34
      const on = (u: number): Point => (flat ? [u, z1] : [x1, u])
      const [from, to] = flat ? [x1, x2] : [z1, z2]
      const openings = [...gaps.map(([p, q, head = HOUSE.door]) => [p, q, 0, head]), ...windows.map(([p, q, sill = HOUSE.sill, head = HOUSE.head]) => [p, q, sill, head])].sort((p, q) => p[0] - q[0])
      // a wall is cut where the rooms beside it change level, so that each piece gets its own height
      const beside = (u: number) => [-0.6, 0.6].map((o) => zone(floor, flat ? u : x1 + o, flat ? z1 + o : u)).map((q) => q && `${q.y} ${q.ceiling}`).join() + (floor === 'base' ? [-0.6, 0.6].map((o) => zone('main', flat ? u : x1 + o, flat ? z1 + o : u)?.y).join() : '')
      const turns = [...new Set([...HOUSE.zones[floor], ...(floor === 'base' ? HOUSE.zones.main : [])].flatMap(([outline]) => outline.map((c) => c[flat ? 0 : 1])))].filter((u) => beside(u - 0.05) !== beside(u + 0.05)).sort((a, b) => a - b)
      const solid = (a: number, b: number, ends: [boolean, boolean]) => {
        // and in short pieces under the slope of a flight of stairs
        const under = flat ? Array.from({ length: Math.floor((b - a) / 0.25) }, (_, i) => a + (i + 1) * 0.25).filter((u) => u < b - 0.1 && floor === 'main' && (well(u, z1) || well(u + 0.25, z1))) : []
        const cuts = [a, ...[...turns.filter((u) => u > a + 0.3 && u < b - 0.3), ...under].sort((p, q) => p - q), b]
        cuts.slice(1).forEach((q, i) => add(on(cuts[i]), on(q), half, [i === 0 && ends[0], i === cuts.length - 2 && ends[1]]))
      }
      let u = from - half
      for (const [p, q, sill, head] of openings) {
        solid(u, p, [u === from - half, false])
        if (windows.some(([a]) => a === p) && sliding(sill, head)) {
          // one half stays, the other slides behind it
          add(on(p), on((p + q) / 2), half, [false, false], late ? 0.04 : 0, head)
          add(on((p + q) / 2), on(q), half, [false, false], late ? 0 : 0.04, head)
        } else add(on(p), on(q), half, [false, false], sill, head, HOUSE.shaped.some(([layer, z, , wall, , along]) => layer === floor && flat === !along && z === (flat ? z1 : x1) && wall[0][0] === p))
        u = q
      }
      solid(u, to + half, [u === from - half, true])
    }
    for (const [x1, z1, x2, z2, gaps, windows, thickness, most = Infinity] of FLOOR_PLANS[floor].free ?? []) {
      cap = most
      const [half, long] = [thickness / 34, Math.hypot(x2 - x1, z2 - z1)]
      const [dx, dz] = [(x2 - x1) / long, (z2 - z1) / long]
      const on = (u: number, off = 0): Point => [x1 + dx * u - dz * off, z1 + dz * u + dx * off]
      const beside = (u: number) => [-0.6, 0.6].map((o) => zone(floor, ...on(u, o))).map((q) => q && `${q.y} ${q.ceiling}`).join()
      const turns = Array.from({ length: Math.floor(long / 0.25) }, (_, i) => (i + 1) * 0.25).filter((u) => beside(u - 0.13) !== beside(u + 0.12))
      const solid = (a: number, b: number, ends: [boolean, boolean]) => {
        const cuts = [a, ...turns.filter((u, i) => u > a + 0.3 && u < b - 0.3 && !(u - turns[i - 1] < 0.3)), b]
        cuts.slice(1).forEach((q, i) => add(on(cuts[i]), on(q), half, [i === 0 && ends[0], i === cuts.length - 2 && ends[1]]))
      }
      let u = -half
      for (const [p, q, sill, head] of [...gaps.map(([p, q, head = HOUSE.door]) => [p, q, 0, head]), ...windows.map(([p, q, sill = HOUSE.sill, head = HOUSE.head]) => [p, q, sill, head])].sort((p, q) => p[0] - q[0])) {
        solid(u, p, [u === -half, false])
        if (windows.some(([a]) => a === p) && sliding(sill, head)) {
          add(on(p), on((p + q) / 2), half, [false, false], late ? 0.04 : 0, head)
          add(on((p + q) / 2), on(q), half, [false, false], late ? 0 : 0.04, head)
        } else add(on(p), on(q), half, [false, false], sill, head)
        u = q
      }
      solid(u, long + half, [u === -half, true])
    }
    cap = Infinity
    for (const [x1, z1, x2, z2, g0, g1] of FLOOR_PLANS[floor].diag) {
      const length = Math.hypot(x2 - x1, z2 - z1)
      const on = (d: number): Point => [x1 + ((x2 - x1) * d) / length, z1 + ((z2 - z1) * d) / length]
      add(on(0), on(g0), 0.15, [true, false])
      if (g1 > g0) add(on(g0), on(g1), 0.15, [false, false], 0, HOUSE.door)
      add(on(g1), on(length), 0.15, [false, true])
    }
    return out
  }

  /** A flight of outdoor steps as boxes; the last rise is onto whatever it leads to. */
  const steps = HOUSE.steps.flatMap(([area, up, count, from, to]) =>
    Array.from({ length: count }, (_, i): Block => {
      const [[x0, z0], , [x1, z1]] = area
      const k = i / count
      const outline = up === 'E' ? rect(x0 + (x1 - x0) * k, z0, (x1 - x0) * (1 - k), z1 - z0) : rect(x0, up === 'N' ? z0 : z0 + (z1 - z0) * k, x1 - x0, (z1 - z0) * (1 - k))
      return { layer: 'main', kind: 'step', outline, low: from, high: from + ((to - from) * (i + 1)) / (count + 1), art: 'main' }
    }),
  )
  const lines = (points: Point[], half: number, high: number): Block[] => points.slice(1).map((b, i) => ({ layer: 'ground', kind: 'fence', outline: along(points[i], b, half), low: 0, high }))
  /** The gates in the fences, which are doors like any other: hung on their first post, and swinging to the back or to the street. */
  const GATES: Hung[] = SITE.gates.map(([h, l], i) => {
    const closed = (Math.atan2(l[1] - h[1], l[0] - h[0]) * 180) / Math.PI
    const way = SITE.swing[i] === 'back' ? -90 : 90
    const name = `${SITE.swing[i] === 'back' ? 'Back' : 'Side'} gate${SITE.swing.indexOf(SITE.swing[i]) === i ? '' : ` ${i + 1}`}`
    return { id: `${own}door.${name}`, layer: 'ground', name, x: h[0], z: h[1], width: Math.hypot(h[0] - l[0], h[1] - l[1]), closed, open: closed + ((((way - closed + 180) % 360) + 360) % 360) - 180, y: 0, high: 6, shut: true, gate: true }
  })
  const BARN: Hung[] = [SITE.shed_door].flatMap((q) => {
    if (!q) return []
    const closed = (Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]) * 180) / Math.PI
    return [{ id: `${own}door.Shed door`, layer: 'ground' as const, name: 'Shed door', x: q[0][0], z: q[0][1], width: Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), closed, open: closed - 105, y: 0.12, high: 6.55, shut: true, barn: true }]
  })
  const FENCING = SITE.fencing ?? []
  const HINGED: Hung[] = FENCING.flatMap(swings).map(({ hinge: [x, z], latch, turn, look }, i) => {
    const closed = (Math.atan2(latch[1] - z, latch[0] - x) * 180) / Math.PI
    const name = i ? `Gate ${i + 1}` : 'Gate'
    return { id: `${own}door.${name}`, layer: 'ground', name, x, z, width: Math.hypot(latch[0] - x, latch[1] - z), closed, open: closed + turn, y: 0, high: look.high, shut: true, gate: true, look }
  })
  const DOORS = [...HUNG, ...SLIDERS, ...GATES, ...HINGED, ...BARN]
  const main = (kind: string, outline: Point[], low: number, high: number): Block => ({ layer: 'main', kind, outline, low, high })

  /** Everything upright, doorways included. */
  const ALL: Block[] = [
    ...FLOORS.flatMap(walls),
    ...(HOUSE.bay_window ? [HOUSE.bay_window] : []).flatMap(([bay, foot, sill, head, top]) =>
      bay.slice(1).flatMap((b, i): Block[] => {
        const wall = along(bay[i], b, 0.2)
        return [main('wall', wall, foot, sill), main('glass', along(bay[i], b, 0.1), sill, head), main('wall', wall, head, top)]
      }),
    ),
    ...FLOORS.flatMap((layer) => FLOOR_PLANS[layer].solids.map((o): Block => { const [outline, low, high, kind] = o; return { layer, kind, outline, low, high, pane: kind === 'glass', art: kind === 'furniture' ? layer : undefined, ...(isWorktop(o) && { movable: true }) } })),
    ...HOUSE.outside.map(([outline, high, low = 0, tone]): Block => ({ ...main('slab', outline, low, high), art: 'main', ...(tone && { tone }) })),
    ...steps,
    ...HOUSE.rails.map(([layer, a, b, low, high, climb, half]): Block => ({ layer, kind: 'rail', outline: along(a, b, half), low, high, climb: climb || undefined })),
    ...(HOUSE.newels ?? []).map(([layer, [x, z], low, high]): Block => ({ layer, kind: 'newel', outline: rect(x - 0.22, z - 0.22, 0.44, 0.44), low, high })),
    ...(HOUSE.sides ?? []).map(([layer, outline, low, high]): Block => ({ layer, kind: 'wall', outline, low, high })),
    ...HOUSE.posts.map(([[x, z], low, high, tone]): Block => ({ ...main('post', rect(x - 0.22, z - 0.22, 0.44, 0.44), low, high), ...(tone && { tone }) })),
    ...HOUSE.yard.map(([outline, low, high, layer, kind]): Block => ({ layer, kind, outline, low, high })),
    ...TREADS.map((t): Block => ({ ...t, art: undefined, kind: 'tread' })),
    ...THINGS.filter((t) => !drives(t.kind)).flatMap((t) => t.parts.filter((p) => p.stop).map((p): Block => ({ layer: t.layer, kind: 'thing', movable: true, outline: footprint(p).map((q) => turned(t.x, t.z, t.turn, q)), low: t.y + p.y[0], high: t.y + p.y[1] }))),
    ...DEVICES.flatMap(({ kind, floor, at, y, turn, size, door }): Block[] => {
      const [w, h, d] = size ?? SIZES[kind] ?? [0, 0, 0]
      return door ? [] : parts(kind, w, h, d).filter((p) => p.stop).map((p) => ({ layer: floor, kind: 'thing', outline: footprint(p).map((q) => turned(...at, turn, q)), low: y + p.y[0], high: y + p.y[1] }))
    }),
    // doors, and garage doors below: in the way until they are open
    ...DOORS.map((d): Block => ({ layer: d.layer, kind: 'door', device: d.id, outline: along([d.x, d.z], turned(d.x, d.z, d.closed, [d.width, 0]), 0.07), leaf: d.slide ? undefined : along([d.x, d.z], turned(d.x, d.z, d.open, [d.width, 0]), 0.07), low: d.y, high: d.y + d.high })),
    ...DEVICES.flatMap(({ id, floor, span }): Block[] => (span ? [{ layer: floor, kind: 'cover', device: id, outline: along([span[0], span[1]], [span[2], span[3]], 0.12), low: 0, high: LEVEL.garage + span[4] }] : [])),
    // ---------- the yard ----------
    ...SITE.fences.flatMap((f) => lines(f, 0.12, 6)),
    ...FENCING.flatMap((f) => { const look = lookOf(f); return stretches(f).map((q) => (f.kind === 'hedge' ? grown(f, q) : q)).map(([a, b]): Block => ({ layer: 'ground', kind: f.kind === 'hedge' ? 'hedge' : 'fence', outline: along(a, b, FENCES[f.kind].wide / 2), low: 0, high: look.high, fence: look })) }),
    // a post at either end of a gate
    ...SITE.gates.flat().map(([x, z]): Block => ({ layer: 'ground', kind: 'fence', outline: rect(x - 0.2, z - 0.2, 0.4, 0.4), low: 0, high: 6.3 })),
    ...SITE.solids.map(([kind, outline, low, high]): Block => ({ layer: 'ground', kind, outline, low, high, art: kind === 'bed' ? 'ground' : undefined })),
  ]

  const BLOCKS = ALL.filter((b) => b.kind !== 'opening')
  const DOORWAYS = ALL.filter((b) => b.kind === 'opening')

  /** Trees and shrubs that stop you: x, z and the radius near the ground. */
  const TRUNKS: [x: number, z: number, radius: number][] = [
    ...[...SITE.trees, ...SITE.street].map(([x, z]): [number, number, number] => [x, z, 0.7]),
    ...[...SITE.spruces, ...SITE.junipers].map(([x, z, r]): [number, number, number] => [x, z, r * 0.8]),
  ]

  const { ROOFS, SEAT, ...lifted } = seated(HOUSE, BLOCKS)
  const { gables: GABLES } = lifted

  /** Everything to walk on that isn't the top of a block. */
  const SURFACES: Surface[] = [
    ...ZONES.map((q): Surface => ({ layer: q.layer, outline: q.outline, height: () => q.y })),
    ...FLIGHTS.map((f): Surface => ({ layer: f.layer, outline: f.area, height: f.height })),
    // a landing is stood on like a floor; the steps beside a flight give way under the feet like those of the flight itself
    ...(HOUSE.wider ?? []).filter(([, q]) => [0, 1].every((k) => Math.max(...q.map((p) => p[k])) - Math.min(...q.map((p) => p[k])) > 2)).map(([layer, outline, , high]): Surface => ({ layer, outline, height: () => high })),
    ...ROOFS.map((r): Surface => ({ layer: 'roofs', outline: r.outline, height: r.height })),
  ]
  return { plan, SITE, HOUSE: { ...HOUSE, ...lifted }, SEAT, FLOOR_PLANS, LEVEL, PIT, DEVICES, ZONES, zone, FLIGHTS, WELLS, TREADS, THINGS, UNKNOWN, DOORS, BLOCKS, DOORWAYS, TRUNKS, ROOFS, GABLES, SURFACES }
}
export type House = ReturnType<typeof raise>

/**
 * A plan has the roof begin where the wall ends, along the middle of it: at its outer face the wall would come out through the shingles. So
 * the whole of the roof sits as much higher as the thickest wall under the steepest slope needs, with everything that is on it, and no wall
 * has to be cut.
 */
function seated(house: Plan['house'], blocks: Block[]) {
  const yard = { has: (name: string) => name === 'shed' || name === 'gazebo' || name === 'deck' || onPosts(name) }
  const all = Object.entries(house.roofs).flatMap(([name, faces]) => faces.map(([outline, p]) => ({ name, outline, height: plane(p) })))
  const walls = blocks.filter((b) => b.kind === 'wall' && b.layer !== 'ground')
  let by = 0
  for (const { name, outline, height } of all) {
    if (yard.has(name)) continue
    const [x0, x1, z0, z1] = [Math.min(...outline.map((p) => p[0])), Math.max(...outline.map((p) => p[0])), Math.min(...outline.map((p) => p[1])), Math.max(...outline.map((p) => p[1]))]
    for (const w of walls) for (const [x, z] of w.outline) {
      if (x < x0 || x > x1 || z < z0 || z > z1) continue
      const over = w.high - height(x, z)
      if (over > -0.06 && over < 0.36 && inside(outline, x, z)) by = Math.max(by, over + 0.06)
    }
  }
  const up = (n: number) => n + by
  const porches = all.filter((r) => onPosts(r.name))
  const rests = (n: number) => walls.some((w) => Math.abs(w.high - n) < 0.12)
  return {
    SEAT: by,
    ROOFS: all.map((r) => (yard.has(r.name) || !by ? r : { ...r, height: (x: number, z: number) => r.height(x, z) + by })),
    gables: house.gables.map(([line, ends]): Plan['house']['gables'][number] => porches.some((r) => line.every(([x, z, , high]) => Math.abs(r.height(x, z) - high) < 0.05) || (line.length === 3 && [0, 1].every((i) => Math.abs(r.height(line[i][0], line[i][1]) - line[i][3]) < 0.05))) ? [line, ends] : [line.map(([x, z, low, high]) => [x, z, rests(low) ? low : up(low), up(high)]), ends]),
    ...(house.panes && { panes: house.panes.map((q) => q.map(([x, z, y]): [number, number, number] => [x, z, up(y)])) }),
    ...(house.gutters && { gutters: house.gutters.map(([layer, a, b, high, out]): NonNullable<Plan['house']['gutters']>[number] => [layer, a, b, layer === 'ground' ? high : up(high), out]) }),
  }
}

/** The home, which most of the app is about. */
export const HOME = raise(HOME_PLAN)
export const { LEVEL, PIT, ZONES, zone, FLIGHTS, WELLS, TREADS, THINGS, UNKNOWN, DOORS, BLOCKS, DOORWAYS, TRUNKS, ROOFS, GABLES, SURFACES } = HOME

/** The walls of a house as they are drawn: what a roof doesn't sit on, but passes by, ends a little under it, and so does every gable. */
export function underRoofs({ BLOCKS, GABLES, ROOFS }: House): Pick<House, 'BLOCKS' | 'GABLES'> {
  const over = ROOFS.filter((r) => !onPosts(r.name))
  const boxes = over.map((r) => [Math.min(...r.outline.map((p) => p[0])), Math.min(...r.outline.map((p) => p[1])), Math.max(...r.outline.map((p) => p[0])), Math.max(...r.outline.map((p) => p[1]))])
  // between two roofs a gable goes up to the higher one
  const tucked = (x: number, z: number, top: number, higher = false, lies = (_: House['ROOFS'][number]) => true) => {
    let best = higher ? -Infinity : top
    over.forEach((r, i) => {
    const [x0, z0, x1, z1] = boxes[i]
    if (x < x0 - 0.05 || x > x1 + 0.05 || z < z0 - 0.05 || z > z1 + 0.05 || !lies(r)) return
    const on = r.height(x, z)
    // on an edge it counts as under it
    if (on < top + (higher ? 0.2 : 0.03) && on > top - 0.8 && (inside(r.outline, x, z) || inside(r.outline, x + 0.03, z + 0.04) || inside(r.outline, x - 0.04, z - 0.03))) best = higher ? Math.max(best, on - 0.2) : Math.min(best, on - 0.2)
    })
    return Math.min(top, best > -Infinity ? best : top)
  }
  // a roof that only leans against one face of a wall is not over it, and the wall goes on up behind
  const above = ({ outline: [p, q, r, t] }: Block) => {
    const [a, b, c, d] = Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(t[0] - p[0], t[1] - p[1]) ? [q, r, t, p] : [p, q, r, t]
    const middle = [0.02, 0.25, 0.5, 0.75, 0.98].map((k) => [0, 1].map((m) => ((a[m] + d[m]) * (1 - k) + (b[m] + c[m]) * k) / 2))
    return (roof: House['ROOFS'][number]) => middle.some(([x, z]) => inside(roof.outline, x, z))
  }
  return {
    BLOCKS: BLOCKS.map((b) => (b.kind !== 'wall' || b.layer === 'ground' ? b : { ...b, high: Math.min(...b.outline.map(([x, z]) => tucked(x, z, b.high, false, above(b)))) })),
    GABLES: GABLES.map(([line, ends]): (typeof GABLES)[number] => [line.map(([x, z, low, top]) => { const t = tucked(x, z, top, true); return [x, z, Math.min(low, t), t] }), ends]),
  }
}
