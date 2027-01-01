/**
 * What is behind the front door of a house that nobody has drawn: rooms, stairs, doors and furniture, worked out from its outline
 * on the map and from what the street sees of it. The same house always gets the same rooms, on every device.
 */
import { addHole, addRoom, type Craft, type Box, empty, type Hole, LEVELS, type Placed, STAIR, without } from './craft'
import { turned } from './house'
import type { Floor, Point } from './plan'
import { dice, type Face, type Rough } from '../base/rough'
import type { Spot } from '../play/walk'
import type { Building } from '../earth/tile'

export type Use = 'living' | 'kitchen' | 'dining' | 'bedroom' | 'kids' | 'bath' | 'laundry' | 'office' | 'garage' | 'hall' | 'den'
export type Cell = { box: Box; floor: Floor; use: Use }
export type Inside = { craft: Craft; spot: Spot; cells: Cell[]; /** How many beds there are. */ beds: number; half: number; deep: number; /** In front of the front door, on the plan of the house. */ step: Point | null }
const half = (v: number) => Math.round(v * 2) / 2
const sizeOf = ([a, b, c, d]: Box) => (c - a) * (d - b)
const has = ([a, b, c, d]: Box, x: number, z: number) => x > a && x < c && z > b && z < d
const meet = (a: Box, b: Box) => a[0] < b[2] - 0.05 && a[2] > b[0] + 0.05 && a[1] < b[3] - 0.05 && a[3] > b[1] + 0.05
/** The stretch of wall between two rooms. */
function between(a: Box, b: Box): { along: 'x' | 'z'; line: number; from: number; to: number } | null {
  for (const [p, q] of [[a, b], [b, a]]) {
    if (Math.abs(p[2] - q[0]) < 0.1) { const [from, to] = [Math.max(p[1], q[1]), Math.min(p[3], q[3])]; if (to - from > 3.4) return { along: 'z', line: q[0], from, to } }
    if (Math.abs(p[3] - q[1]) < 0.1) { const [from, to] = [Math.max(p[0], q[0]), Math.min(p[2], q[2])]; if (to - from > 3.4) return { along: 'x', line: q[1], from, to } }
  }
  return null
}

export function indoorsOf(b: Building, r: Rough, colors: Craft['colors']): Inside | null {
  if (r.town || b.kind !== 'house' || !r.wings.length || !r.door) return null
  const roll = dice(b.id + 71)
  const big = r.wings.reduce((a, w) => (w.w * w.d > a.w * a.d ? w : a))
  const storeys = (eave: number) => Math.round((eave - 1.2) / 9)
  if (big.w < 18 || big.d < 13 || big.w > 110 || storeys(big.eave) > 2) return null
  const spot: Spot = { x: big.x, z: big.z, turn: big.turn }
  const local = (x: number, z: number): Point => turned(0, 0, -spot.turn, [x - spot.x, z - spot.z])
  const facing = (f: Face): Point => turned(0, 0, f.turn - spot.turn, [0, 1])

  // ---------- the shell: wings overlap on the map, rooms don't ----------
  const wings = r.wings.map((w) => {
    const [x, z] = local(w.x, w.z)
    const across = Math.abs(Math.sin(((w.turn - spot.turn) * Math.PI) / 180)) > 0.5
    const [p, q] = across ? [w.d / 2, w.w / 2] : [w.w / 2, w.d / 2]
    return { box: [half(x - p), half(z - q), half(x + p), half(z + q)] as Box, up: storeys(w.eave) > 1, main: w === big }
  }).sort((a, b) => +b.main - +a.main || sizeOf(b.box) - sizeOf(a.box))
  let shell: { box: Box; up: boolean; main: boolean }[] = []
  for (const w of wings) shell = [...shell, ...without([w.box], shell.map((s) => s.box)).filter(([x0, z0, x1, z1]) => x1 - x0 > 3.9 && z1 - z0 > 3.9).map((box) => ({ ...w, box }))]
  const main = shell[0].box
  const twice = shell[0].up

  let rooms: { box: Box; use?: Use }[] = shell.map(({ box }) => ({ box }))
  /** Cuts a room in two, if both halves are worth it. */
  const cut = (box: Box, way: 0 | 1, at: number): Box[] => (at < box[way] + 3.9 || at > box[way + 2] - 3.9 ? [box] : way ? [[box[0], box[1], box[2], at], [box[0], at, box[2], box[3]]] : [[box[0], box[1], at, box[3]], [at, box[1], box[2], box[3]]])
  const cuts = (boxes: Box[], way: 0 | 1, at: number) => boxes.flatMap((q) => cut(q, way, at))

  // ---------- the garage, behind its door ----------
  if (r.garage) {
    const [x, z] = local(r.garage.x, r.garage.z)
    const [fx, fz] = facing(r.garage)
    const [px, pz] = [x - fx * 3, z - fz * 3]
    const home = rooms.find((o) => has(o.box, px, pz))
    if (home) {
      const way = Math.abs(fx) > 0.5 ? 1 : 0 // the garage is cut off along its door first
      const [mid, wide] = [way ? z : x, r.garage.w / 2 + 1.5]
      let parts = cuts(cuts([home.box], way, half(mid - wide)), way, half(mid + wide))
      const strip = parts.find((q) => has(q, px, pz))
      if (strip) {
        const deep = way ? 0 : 1
        const sign = way ? fx : fz
        const back = sign > 0 ? strip[deep + 2] - 21 : strip[deep] + 21
        const [inner] = [cut(strip, deep, half(back))]
        parts = [...parts.filter((q) => q !== strip), ...inner]
        const own = inner.find((q) => has(q, px, pz)) ?? strip
        // a garage that would take the whole house stays a painted door
        if (sizeOf(own) < shell.reduce((s, o) => s + sizeOf(o.box), 0) * 0.55) rooms = [...rooms.filter((o) => o !== home), ...parts.map((box) => ({ box, use: box === own ? ('garage' as const) : undefined }))]
      }
    }
  }

  // ---------- the stairs, along a wall of the main part ----------
  const [dx, dz] = local(r.door.x, r.door.z)
  const [ox, oz] = facing(r.door)
  let stair: { x: number; z: number; up: 'E' | 'W'; box: Box; hall: Box } | null = null
  if (twice) {
    const tries = rooms.filter((o) => !o.use && o.box[0] >= main[0] - 0.1 && o.box[2] <= main[2] + 0.1 && o.box[1] >= main[1] - 0.1 && o.box[3] <= main[3] + 0.1).flatMap(({ box }) =>
      [box[1] + 0.3, box[3] - STAIR.wide - 0.3].flatMap((z) => [box[0] + 3.6, box[2] - STAIR.long - 3.6, half((box[0] + box[2] - STAIR.long) / 2)].flatMap((x) => (['E', 'W'] as const).map((up) => ({ x, z, up, room: box })))),
    ).filter((s) => s.x >= s.room[0] + (s.up === 'E' ? 3.4 : 0.2) && s.x + STAIR.long <= s.room[2] - (s.up === 'W' ? 3.4 : 0.2) && (s.up === 'E' ? s.x + STAIR.long < main[2] - 3.4 : s.x > main[0] + 3.4))
      // not in the way of whoever comes in
      .filter((s) => Math.abs(dx - (s.x + STAIR.long / 2)) > STAIR.long / 2 + 2 || Math.abs(dz - (s.z + STAIR.wide / 2)) > STAIR.wide / 2 + 4)
      .map((s) => ({ s, k: Math.hypot(dx - (s.up === 'E' ? s.x : s.x + STAIR.long), dz - s.z) + roll() * 6 }))
      .sort((a, b) => a.k - b.k)
    const s = tries[0]?.s
    if (s) {
      const box: Box = [s.x, s.z, s.x + STAIR.long, s.z + STAIR.wide]
      // the hall upstairs runs past the stairs, on the side where there is more room
      let [z0, z1] = main[3] - box[3] > box[1] - main[1] ? [box[1] - 0.3, box[3] + 3.8] : [box[1] - 3.8, box[3] + 0.3]
      if (z0 - main[1] < 7.5) z0 = main[1]
      if (main[3] - z1 < 7.5) z1 = main[3]
      stair = { x: s.x, z: s.z, up: s.up, box, hall: [main[0], half(z0), main[2], half(z1)] }
    }
  }
  /** Where no wall may go: across the stairs and at their feet, and right at the front door. */
  const keep: Box[] = [...(stair ? [[stair.box[0] - 3.4, stair.box[1] - 0.1, stair.box[2] + 3.4, stair.box[3] + 0.1] as Box] : []), [dx - 2.4 - Math.abs(ox) * 3, dz - 2.4 - Math.abs(oz) * 3, dx + 2.4 + Math.abs(ox) * 3, dz + 2.4 + Math.abs(oz) * 3]]
  /** Divides a room until every part of it is about as large as a room should be. */
  const divide = (box: Box, most: number, clear: Box[]): Box[] => {
    const [w, d] = [box[2] - box[0], box[3] - box[1]]
    const long = Math.max(w, d)
    if (sizeOf(box) < most || long < 17) return [box]
    const way = w >= d ? 0 : 1
    const spots = [0.5, 0.42, 0.58, 0.36, 0.64].map((k) => half(box[way] + long * (k + (roll() - 0.5) * 0.06)))
    const at = spots.find((s) => s > box[way] + 8 && s < box[way + 2] - 8 && !clear.some((c) => meet(c, box) && s > c[way] && s < c[way + 2]))
    return at === undefined ? [box] : cut(box, way, at).flatMap((q) => divide(q, most, clear))
  }
  const atDoor = (q: Box) => has(q, dx - ox * 1.5, dz - oz * 1.5)
  /** Gives a floor a bath, out of the end of a room that can spare it. */
  const bathed = (all: { box: Box; use?: Use }[], clear: Box[]) => {
    if (all.some((o) => !o.use && sizeOf(o.box) < 95)) return all
    const from = all.filter((o) => !o.use).sort((a, b) => sizeOf(b.box) - sizeOf(a.box))
    for (const o of from) {
      const way = o.box[2] - o.box[0] >= o.box[3] - o.box[1] ? 0 : 1
      if (o.box[way + 2] - o.box[way] < 15.5) continue
      for (const at of [o.box[way] + 6, o.box[way + 2] - 6]) {
        if (clear.some((c) => meet(c, o.box) && at > c[way] && at < c[way + 2])) continue
        const [p, q] = cut(o.box, way, at)
        const [small, rest] = sizeOf(p) < sizeOf(q) ? [p, q] : [q, p]
        if (clear.some((c) => meet(c, small))) continue
        const two = small[3 - way] - small[1 - way] > 14 ? cut(small, way ? 0 : 1, half(small[1 - way] + 7.5)) : [small]
        return [...all.filter((x) => x !== o), { box: rest }, ...two.map((box, i): { box: Box; use: Use } => ({ box, use: i ? 'laundry' : 'bath' }))]
      }
    }
    return all
  }

  // ---------- what each room is for ----------
  let low = rooms.flatMap((o) => (o.use ? [o] : divide(o.box, 330, keep).map((box): { box: Box; use?: Use } => ({ box }))))
  low = bathed(low, keep)
  const first = low.find((o) => atDoor(o.box)) ?? low.filter((o) => !o.use).sort((a, b) => sizeOf(b.box) - sizeOf(a.box))[0]
  if (!first || first.use === 'garage') return null
  first.use = first.use && first.use !== 'bath' ? first.use : 'living'
  const wish = (list: Use[]) => { let i = 0; return (o: { box: Box; use?: Use }) => { if (!o.use) o.use = sizeOf(o.box) < 60 ? (low.some((x) => x.use === 'laundry') ? 'bath' : 'laundry') : (list[i++] ?? 'den') } }
  const left = low.filter((o) => !o.use).sort((a, b) => sizeOf(b.box) - sizeOf(a.box))
  // the kitchen is next to the living room
  const next = left.filter((o) => sizeOf(o.box) > 80 && between(o.box, first.box))[0] ?? left.find((o) => sizeOf(o.box) > 80)
  if (next) next.use = 'kitchen'
  left.forEach(wish(twice ? ['dining', 'office', 'den'] : ['bedroom', 'bedroom', 'kids', 'office']))
  const cells: Cell[] = low.map((o) => ({ box: o.box, floor: 'main', use: o.use! }))
  if (twice) {
    const tops = shell.filter((s) => s.up)
    let up: { box: Box; use?: Use }[] = stair ? [{ box: stair.hall, use: 'hall' }, ...without(tops.map((s) => s.box), [stair.hall]).map((box) => ({ box }))] : tops.map((s) => ({ box: s.box }))
    up = up.filter((o) => o.box[2] - o.box[0] > 3.9 && o.box[3] - o.box[1] > 3.9)
    // without a way up it is only there to be looked at from the street
    if (stair) up = bathed(up.flatMap((o) => (o.use ? [o] : divide(o.box, 210, []).map((box): { box: Box; use?: Use } => ({ box })))), [])
    let kids = 0
    up.filter((o) => !o.use).sort((a, b) => sizeOf(b.box) - sizeOf(a.box)).forEach((o, i) => { o.use = sizeOf(o.box) < 60 ? 'bath' : i === 0 ? 'bedroom' : kids++ % 3 === 2 ? 'office' : 'kids' })
    cells.push(...up.map((o): Cell => ({ box: o.box, floor: 'up', use: o.use! })))
  }

  // ---------- walls, doors and windows ----------
  const wood = ['plank', 'wide', 'board'][Math.floor(roll() * 3)]
  const FINISH: Record<Use, string> = { living: wood, kitchen: roll() < 0.5 ? 'tile' : wood, dining: wood, bedroom: 'carpet', kids: 'carpet', bath: 'tile', laundry: 'tile', office: wood, garage: 'slab', hall: wood, den: 'carpet' }
  // most rooms are light, one or two have a color
  const LIGHT = ['#f3ead8', '#efe6d6', '#e9ebe4', '#f1e4d3', '#e6eaec'][Math.floor(roll() * 5)]
  const HUES = ['#b9cdb4', '#a9c3cf', '#e3b9a0', '#d9c58c', '#c3b5d3', '#9db8b0', '#d8a79a']
  const paintOf = (use: Use) => (use === 'garage' ? '#e4e0d6' : use === 'kids' ? HUES[Math.floor(roll() * HUES.length)] : roll() < 0.35 && use !== 'hall' ? HUES[Math.floor(roll() * HUES.length)] : LIGHT)
  let c: Craft = { ...empty('House'), colors, roof: r.wings.some((w) => w.roof === 'hip') ? 'hip' : 'gable' }
  for (const { box: [x0, z0, x1, z1], floor, use } of cells) c = addRoom(c, { floor, x: x0, z: z0, w: x1 - x0, d: z1 - z0, finish: FINISH[use], paint: paintOf(use) })
  if (stair) c = { ...c, stairs: [{ x: stair.x, z: stair.z, up: stair.up }] }
  const clear: { floor: Floor; box: Box }[] = stair ? [{ floor: 'main', box: [stair.box[0] - (stair.up === 'E' ? 3.2 : 0), stair.box[1], stair.box[2] + (stair.up === 'W' ? 3.2 : 0), stair.box[3]] }, { floor: 'up', box: [stair.box[0] - (stair.up === 'W' ? 3.2 : 0), stair.box[1], stair.box[2] + (stair.up === 'E' ? 3.2 : 0), stair.box[3]] }] : []
  const panes: { floor: Floor; box: Box }[] = []
  const hole = (kind: Hole, floor: Floor, x: number, z: number) => {
    const next = addHole(c, kind, floor, x, z)
    if (!next) return false
    c = next
    const o = c.openings.at(-1)!
    const [mid, reach] = [(o.from + o.to) / 2, (o.to - o.from) / 2 + 0.3]
    const deep = o.sill ? 1.6 : 3.2
    ;(o.sill ? panes : clear).push({ floor, box: o.along === 'x' ? [mid - reach, o.line - deep, mid + reach, o.line + deep] : [o.line - deep, mid - reach, o.line + deep, mid + reach] })
    return true
  }
  if (!hole('door', 'main', dx - ox * 0.2, dz - oz * 0.2)) return null
  // every room is reached from the front door, if it can be not through somebody's bedroom
  const COST: Record<Use, number> = { hall: 0, living: 1, dining: 2, kitchen: 2, den: 4, office: 8, laundry: 14, bedroom: 16, kids: 16, garage: 30, bath: 40 }
  for (const floor of ['main', 'up'] as const) {
    const all = cells.filter((o) => o.floor === floor)
    const start = floor === 'main' ? all.find((o) => o.box === first.box)! : all.find((o) => o.use === 'hall')
    if (!start) continue
    const reached = new Set([start])
    const cost = new Map([[start, 0]])
    const failed = new Set<string>()
    for (;;) {
      const options = [...reached].flatMap((a) => all.filter((o) => !reached.has(o)).flatMap((o) => {
        const w = between(a.box, o.box)
        const key = `${all.indexOf(a)} ${all.indexOf(o)}`
        return w && !failed.has(key) ? [{ a, o, w, key, k: cost.get(a)! + COST[a.use] - (w.to - w.from) * 0.02 }] : []
      })).sort((p, q) => p.k - q.k)
      const best = options[0]
      if (!best) break
      const { a, o, w } = best
      const open = ['living', 'kitchen', 'dining', 'hall'].includes(a.use) && ['kitchen', 'dining', 'living', 'den'].includes(o.use)
      const span = (open ? 5 : 3) + 0.8
      const spots = Array.from({ length: Math.floor((w.to - w.from) * 2) + 1 }, (_, i) => w.from + i / 2)
        .filter((u) => u >= w.from + Math.min(span, w.to - w.from) / 2 && u <= w.to - Math.min(span, w.to - w.from) / 2)
        .sort((p, q) => Math.abs(p - (w.from + w.to) / 2) - Math.abs(q - (w.from + w.to) / 2))
      const at = spots.find((u) => {
        const box: Box = w.along === 'x' ? [u - span / 2, w.line - 1, u + span / 2, w.line + 1] : [w.line - 1, u - span / 2, w.line + 1, u + span / 2]
        return !(stair && meet(stair.box, box))
      })
      if (at === undefined || !(w.along === 'x' ? hole(open ? 'arch' : 'door', floor, at, w.line) : hole(open ? 'arch' : 'door', floor, w.line, at))) {
        failed.add(best.key)
        continue
      }
      reached.add(o)
      cost.set(o, cost.get(a)! + COST[a.use])
    }
  }
  // out into the yard, on the side away from the street
  const outer = (box: Box): [Point, Point][] => {
    const [x0, z0, x1, z1] = box
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2]
    return ([[[mx, z0], [0, -1]], [[mx, z1], [0, 1]], [[x0, mz], [-1, 0]], [[x1, mz], [1, 0]]] as [Point, Point][]).filter(([[x, z], [u, v]]) => !cells.some((o) => o.floor === 'main' && has(o.box, x + u, z + v)))
  }
  const yard = cells.filter((o) => o.floor === 'main' && ['kitchen', 'dining', 'living', 'den'].includes(o.use)).flatMap((o) => outer(o.box)).map(([at, out]) => ({ at, k: out[0] * ox + out[1] * oz })).sort((p, q) => p.k - q.k).find((o) => o.k < 0.5)
  if (yard && !(stair && has([stair.box[0] - 3, stair.box[1] - 1, stair.box[2] + 3, stair.box[3] + 1], ...yard.at))) hole('slider', 'main', ...yard.at)
  const garage = r.garage && local(r.garage.x, r.garage.z)
  for (const f of r.windows) {
    const [x, z] = local(f.x, f.z)
    const [u, v] = facing(f)
    hole(f.w > 5 ? 'window' : 'window', f.y > 9 ? 'up' : 'main', x - u * 0.2, z - v * 0.2)
  }

  // ---------- furniture ----------
  const things: Placed[] = []
  const taken: { floor: Floor; box: Box }[] = [...clear]
  /** Where somebody stands to use something: others may be reached from there as well, but nothing is put there. */
  const feet: { floor: Floor; box: Box }[] = []
  const thing = (floor: Floor, kind: string, x: number, z: number, [w, d, h]: number[], turn = 0, up = 0): Placed => ({ floor, kind, x, z, w, d, h, turn, up: LEVELS[floor] + up })
  /** Puts something with its back to a wall of a room, where it is in nobody's way. facing: only on the wall across from there. */
  const stand = (cell: Cell, kind: string, size: [w: number, d: number, h: number], { corner = false, front = 1.8, up = 0, across, apart = 0.35, light }: { corner?: boolean; front?: number; up?: number; across?: number; apart?: number; /** Under a window if there is one, or else on an outer wall; or never in front of one. */ light?: 'yes' | 'no' } = {}) => {
    const [x0, z0, x1, z1] = cell.box
    const [w, d, h] = size
    let best: { k: number; x: number; z: number; turn: number; box: Box; room: Box } | null = null
    for (const turn of [0, 90, 180, 270]) {
      if (across !== undefined && turn !== across) continue
      const flat = turn % 180 === 0
      const [from, to] = flat ? [x0 + apart + w / 2, x1 - apart - w / 2] : [z0 + apart + w / 2, z1 - apart - w / 2]
      for (let u = from; u <= to + 0.01; u += 0.5) {
        const v = apart + d / 2
        const [x, z] = turn === 0 ? [u, z0 + v] : turn === 180 ? [u, z1 - v] : turn === 270 ? [x0 + v, u] : [x1 - v, u]
        const [p, q] = flat ? [w / 2, d / 2] : [d / 2, w / 2]
        const [fx, fz] = turned(0, 0, turn, [0, front])
        const own: Box = [x - p, z - q, x + p, z + q]
        const room: Box = [Math.min(own[0], own[0] + fx), Math.min(own[1], own[1] + fz), Math.max(own[2], own[2] + fx), Math.max(own[3], own[3] + fz)]
        if (room[0] < x0 || room[1] < z0 || room[2] > x1 || room[3] > z1) continue
        if (taken.some((t) => t.floor === cell.floor && (up > 3 ? meet(t.box, own) && !things.some((o) => o.h < up - 0.2 && Math.hypot(o.x - (t.box[0] + t.box[2]) / 2, o.z - (t.box[1] + t.box[3]) / 2) < 0.1) : meet(t.box, room)))) continue
        if (up < 3 && feet.some((t) => t.floor === cell.floor && meet(t.box, own))) continue
        const window = panes.some((t) => t.floor === cell.floor && meet(t.box, own))
        if (light === 'no' && window) continue
        const glass = h + up > 3 && window
        const [bx, bz] = turned(x, z, turn, [0, -d / 2 - 1])
        const wanted = light !== 'yes' ? 0 : window ? -4 : cells.some((o) => o.floor === cell.floor && has(o.box, bx, bz)) ? 0 : -2
        const off = Math.abs(u - (from + to) / 2) / Math.max(1, to - from)
        const k = (corner ? -off : off) + (glass ? 3 : 0) + wanted + roll() * 0.3
        if (!best || k < best.k) best = { k, x, z, turn, box: own, room }
      }
    }
    if (!best) return null
    const put = thing(cell.floor, kind, best.x, best.z, size, best.turn, up)
    things.push(put)
    taken.push({ floor: cell.floor, box: best.box })
    if (kind === 'sink' || kind === 'vanity') feet.push({ floor: cell.floor, box: best.room })
    return put
  }
  /** Puts the next cabinet of a row beside something, as wide as there is room for. side: -1 for its left. */
  const beside = (cell: Cell, o: Placed, side: -1 | 1): Placed | null => {
    for (const w of [3, 2.5, 2, 1.5]) {
      const [x, z] = turned(o.x, o.z, o.turn, [side * (o.w / 2 + w / 2), 0])
      const q = ([[-w / 2, -o.d / 2], [w / 2, o.d / 2 + 1.8]] as Point[]).map((p) => turned(x, z, o.turn, p))
      const room: Box = [Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1])]
      const [x0, z0, x1, z1] = cell.box
      if (room[0] < x0 + 0.3 || room[1] < z0 + 0.3 || room[2] > x1 - 0.3 || room[3] > z1 - 0.3 || [...taken, ...feet.filter((t) => !meet(t.box, [o.x - 0.1, o.z - 0.1, o.x + 0.1, o.z + 0.1]))].some((t) => t.floor === cell.floor && meet(t.box, room))) continue
      const put = thing(cell.floor, 'cabinet', x, z, [w, o.d, o.h], o.turn)
      const [p, r_] = o.turn % 180 ? [o.d / 2, w / 2] : [w / 2, o.d / 2]
      things.push(put)
      taken.push({ floor: cell.floor, box: [x - p, z - r_, x + p, z + r_] })
      return put
    }
    return null
  }
  /** Puts something down in front of something else, or in the middle of the room. */
  const loose = (cell: Cell, kind: string, size: [number, number, number], x: number, z: number, turn = 0, over = false) => {
    const [p, q] = turn % 180 ? [size[1] / 2, size[0] / 2] : [size[0] / 2, size[1] / 2]
    const box: Box = [x - p, z - q, x + p, z + q]
    if (box[0] < cell.box[0] + 0.3 || box[1] < cell.box[1] + 0.3 || box[2] > cell.box[2] - 0.3 || box[3] > cell.box[3] - 0.3) return false
    if ([...taken, ...feet].some((t) => t.floor === cell.floor && meet(t.box, box)) && !over) return false
    things.push(thing(cell.floor, kind, x, z, size, turn))
    if (!over) taken.push({ floor: cell.floor, box })
    return true
  }
  const ahead = (o: Placed, by: number): Point => turned(o.x, o.z, o.turn, [0, by])
  const dine = (cell: Cell) => {
    const [x0, z0, x1, z1] = cell.box
    const long = x1 - x0 >= z1 - z0
    for (const [u, v] of [[0.5, 0.5], [0.35, 0.5], [0.65, 0.5], [0.5, 0.35], [0.5, 0.65], [0.3, 0.3], [0.7, 0.7], [0.3, 0.7], [0.7, 0.3]]) {
      const [x, z] = [x0 + (x1 - x0) * u, z0 + (z1 - z0) * v]
      const turn = long ? 0 : 90
      // the chairs have to fit as well
      const [p, q] = turn ? [3.4, 3.4] : [3.4, 3.4]
      if (taken.some((t) => t.floor === cell.floor && meet(t.box, [x - p, z - q, x + p, z + q])) || !loose(cell, 'table', [5.2, 3, 2.5], x, z, turn)) continue
      for (const [a, b, t] of [[-1.3, -2.3, 0], [1.3, -2.3, 0], [-1.3, 2.3, 180], [1.3, 2.3, 180]]) { const [cx, cz] = turned(x, z, turn, [a, b]); loose(cell, 'chair', [1.5, 1.6, 3], cx, cz, turn + t) }
      return true
    }
    return false
  }
  let beds = 0
  const bed = (cell: Cell, size: [number, number, number]) => { const o = stand(cell, 'bed', size, { front: 1.6 }); if (o) beds++; return o }
  for (const cell of cells) {
    const { use, box: [x0, z0, x1, z1] } = cell
    if (cell.floor === 'up' && !stair) continue
    const mid: Point = [(x0 + x1) / 2, (z0 + z1) / 2]
    if (use === 'living' || use === 'den') {
      const sofa = stand(cell, 'sofa', use === 'den' ? [5, 3, 2.8] : [7, 3, 2.8], { front: 4 }) ?? stand(cell, 'sofa', [5, 3, 2.8], { front: 2.5 })
      if (sofa) {
        const [tx, tz] = ahead(sofa, 3.6)
        loose(cell, 'rug', [8, 5, 0.05], tx, tz, sofa.turn, true)
        loose(cell, 'table', [4, 2, 1.4], tx, tz, sofa.turn)
        const facing_ = [180, 90, 270].map((k) => (sofa.turn + k) % 360)
        const tv = [5, 4].map((w) => () => stand(cell, 'tvstand', [w, 1.5, 1.7], { across: facing_[0], front: 1, light: 'no' })).concat(facing_.slice(1).map((across) => () => stand(cell, 'tvstand', [4, 1.5, 1.7], { across, front: 1, light: 'no' }))).reduce<Placed | null>((o, go) => o ?? go(), null)
        if (tv) things.push(thing(cell.floor, 'television', tv.x, tv.z, [tv.w - 0.6, 0.8, tv.w > 4.5 ? 2.7 : 2.3], tv.turn, 1.7))
      }
      if (roll() < 0.45) stand(cell, 'fireplace', [5, 1.5, 4.5])
      stand(cell, 'sofa', [3, 3, 2.8], { corner: true })
      stand(cell, 'bookcase', [3, 1, 6], { front: 1 })
      stand(cell, 'plant', [1.6, 1.6, 4], { corner: true, front: 0 })
      stand(cell, 'lamp', [1.4, 1.4, 5], { corner: true, front: 0 })
    } else if (use === 'kitchen') {
      // the sink first, as it wants the window, with the dishwasher beside it
      const sink = stand(cell, 'sink', [5, 2.1, 3], { front: 2.5, light: 'yes' })
      const run = sink ?? stand(cell, 'sink', [3, 2.1, 3], { front: 2.5, light: 'yes' }) ?? stand(cell, 'sink', [2.2, 2, 3], { front: 2, light: 'yes' })
      const row: Placed[] = []
      if (sink) {
        things.pop()
        const k = roll() < 0.5 ? 1 : -1
        const [[ax, az], [bx, bz]] = [turned(sink.x, sink.z, sink.turn, [-k, 0]), turned(sink.x, sink.z, sink.turn, [k * 1.5, 0.05])]
        row.push(thing(cell.floor, 'sink', ax, az, [3, 2.1, 3], sink.turn), thing(cell.floor, 'dishwasher', bx, bz, [2, 2, 2.9], sink.turn))
        things.push(...row)
      }
      stand(cell, 'fridge', [3, 2.6, 5.9], { corner: true })
      const range = stand(cell, 'range', [2.5, 2.2, 3])
      if (range) things.push(thing(cell.floor, 'hood', range.x, range.z, [2.5, 1.3, 1.4], range.turn, 5))
      const above = (o: Placed) => !panes.some((t) => t.floor === cell.floor && meet(t.box, [o.x - 1, o.z - 1, o.x + 1, o.z + 1]))
      // worktop on both sides of the sink, for as far as it goes
      const bases: Placed[] = []
      if (run) for (const side of [-1, 1] as const) for (let o: Placed | null = { ...run, w: sink ? 5 : run.w }, n = 0; o && n < 2; n++) if ((o = beside(cell, o, side))) bases.push(o)
      if (range) for (const side of [-1, 1] as const) { const o = beside(cell, { ...range, d: 2.1 }, side); if (o) bases.push(o) }
      for (const o of bases) {
        if (above(o)) things.push(thing(cell.floor, 'uppers', ...turned(o.x, o.z, o.turn, [0, -0.5]), [o.w, 1.05, 2.6], o.turn, 4.6))
      }
      stand(cell, 'pantry', [2.5, 2.1, 7.6], { corner: true })
      if (!cells.some((o) => o.use === 'dining') && !dine(cell)) dine(cells.find((o) => o.use === 'living')!)
      else if (cells.some((o) => o.use === 'dining') && x1 - x0 > 13 && z1 - z0 > 13) loose(cell, 'counter', [5, 2.6, 3], ...mid, x1 - x0 >= z1 - z0 ? 0 : 90)
    } else if (use === 'dining') {
      dine(cell)
      stand(cell, 'glasscase', [3.4, 1.4, 6.2], { front: 1 })
      stand(cell, 'plant', [1.6, 1.6, 4], { corner: true, front: 0 })
    } else if (use === 'bedroom') {
      const o = bed(cell, [6.4, 6.8, 4]) ?? bed(cell, [5.1, 6.8, 4])
      if (o) for (const side of [-1, 1]) loose(cell, 'table', [1.6, 1.6, 2], ...turned(o.x, o.z, o.turn, [side * (o.w / 2 + 1), -2.4]), o.turn)
      stand(cell, 'dresser', [5, 1.6, 2.8])
      stand(cell, 'lamp', [1.4, 1.4, 5], { corner: true, front: 0 })
    } else if (use === 'kids') {
      const o = bed(cell, [3.3, 6.4, 3.5])
      if (o) loose(cell, 'rug', [6, 4, 0.05], ...ahead(o, 1), o.turn, true)
      if (o && roll() < 0.4) { taken.push({ floor: cell.floor, box: [o.x - 3.2, o.z - 3.2, o.x + 3.2, o.z + 3.2] }); bed(cell, [3.3, 6.4, 3.5]) }
      const desk = stand(cell, 'desk', [4, 2, 2.45], { front: 2.2 })
      if (desk) loose(cell, 'chair', [1.5, 1.6, 3], ...ahead(desk, 1.9), desk.turn + 180)
      stand(cell, 'bookcase', [2.6, 1, 4], { corner: true, front: 1 })
    } else if (use === 'office') {
      const desk = stand(cell, 'desk', [5, 2.5, 2.45], { front: 2.4 })
      if (desk) {
        loose(cell, 'chair', [1.5, 1.6, 3], ...ahead(desk, 2.2), desk.turn + 180)
        things.push(thing(cell.floor, 'monitor', ...turned(desk.x, desk.z, desk.turn, [0, -0.5]), [2.2, 0.7, 1.9], desk.turn, 2.45))
      }
      stand(cell, 'bookcase', [3, 1, 6], { front: 1 })
      stand(cell, 'shelves', [3, 1, 6], { front: 1 })
      stand(cell, 'plant', [1.6, 1.6, 4], { corner: true, front: 0 })
    } else if (use === 'bath') {
      const [n, k, m] = [things.length, taken.length, feet.length]
      const tub = (long = 5) => stand(cell, 'tub', [long, 2.6, 1.6], { corner: true, front: 1 })
      const toilet = (front = 1.2) => stand(cell, 'toilet', [1.5, 2.3, 2.5], { front, corner: true })
      const vanity = () => stand(cell, 'vanity', [3, 1.8, 2.8], { front: 1.5 }) ?? stand(cell, 'vanity', [2, 1.6, 2.8], { front: 1.2 })
      const small = () => stand(cell, 'vanity', [1.6, 1.3, 2.8], { front: 1, corner: true })
      // a tub is no use without the other two: where they don't all fit, it is the one that stays away
      const ways = [() => tub() && toilet() && vanity(), () => tub(4.5) && toilet() && vanity(), () => vanity() && toilet() && tub(4.5), () => toilet() && vanity(), () => vanity() && toilet(), () => small() && toilet(1), () => toilet(1) && small(), () => toilet(1)]
      for (const way of ways) { things.length = n; taken.length = k; feet.length = m; if (way()) break }
    } else if (use === 'laundry') {
      stand(cell, 'washer', [2.3, 2.6, 3.2], { corner: true })
      stand(cell, 'dryer', [2.3, 2.6, 3.2], { corner: true })
      stand(cell, 'builtin', [3, 2, 7.7], { front: 1 })
    } else if (use === 'garage') {
      stand(cell, 'shelves', [4, 1.4, 6], { front: 1 })
      stand(cell, 'desk', [6, 2.2, 3], { front: 1 })
      if (roll() < 0.3) stand(cell, 'fridge', [2.8, 2.5, 5.6], { corner: true })
    } else {
      stand(cell, 'plant', [1.4, 1.4, 3.6], { corner: true, front: 0 })
    }
  }
  if (r.garage && garage) {
    const [u, v] = facing(r.garage)
    things.push({ floor: 'main', kind: 'garagedoor', x: garage[0] + u * 0.42, z: garage[1] + v * 0.42, w: r.garage.w, d: 0.2, h: 7.4, turn: ((r.garage.turn - spot.turn) % 360 + 360) % 360, up: 0.05, fixed: true })
  }
  c = { ...c, things }
  const [bx, bz] = [Math.max(...shell.map((s) => Math.max(Math.abs(s.box[0]), Math.abs(s.box[2])))), Math.max(...shell.map((s) => Math.max(Math.abs(s.box[1]), Math.abs(s.box[3]))))]
  return { craft: c, spot, cells, beds, half: bx, deep: bz, step: [dx + ox * 4, dz + oz * 4] }
}
