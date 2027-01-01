/**
 * Puts what the story needs into a home that doesn't have it: as few things as do it, each where one would look for it, against a wall, in
 * nobody's way, and in front of no door or window. All of it can be moved later. Rules only: the Editor and moving in both ask here.
 */
import { perched } from './backed'
import { type House, inside, turned } from './house'
import { CATALOGUE, type Item, outlineOf, rulesOf } from './layout'
import { type Lack, lacks } from './needs'
import { FLOORS, type Floor, type Point } from './plan'

const KITCHEN = ['fridge', 'range', 'sink', 'dishwasher', 'pantry', 'cabinet', 'counter', 'uppers']
const DESKS = ['desk', 'darkdesk', 'desktop']
/** near: what it belongs to. away: what it has no business next to. free: how much room there is around it, instead of a wall behind it. */
type Way = { near: string[]; away?: string[]; free?: true; /** Upstairs, if there is one. */ up?: true; /** In the garage, if there is one. */ garage?: true }
const WAYS: Record<string, Way> = {
  Fridge: { near: KITCHEN }, Dishwasher: { near: ['sink', ...KITCHEN] }, 'Dining table': { near: KITCHEN, away: ['bed', 'toilet'], free: true },
  'Queen bed': { near: ['nightstand', 'dresser', 'wardrobe'], away: [...KITCHEN, 'sofa', 'table', 'washer'], up: true }, Washer: { near: ['dryer', 'tub', 'vanity', 'sink'], away: ['bed', 'sofa'] }, Dryer: { near: ['washer', 'tub', 'vanity'], away: ['bed', 'sofa'] },
  Desk: { near: ['bookcase', 'shelves', 'sofa'], away: KITCHEN }, 'TV on a stand': { near: ['sofa'], away: KITCHEN }, 'Workshop desk': { near: ['toolchest', 'mower', 'garagedoor', 'toteshelf'], away: ['bed', 'toilet', ...KITCHEN], garage: true }, Dresser: { near: ['bed'], away: KITCHEN },
  // and what a home is furnished with that nobody has furnished
  Range: { near: KITCHEN }, 'Kitchen sink': { near: KITCHEN }, Sofa: { near: ['television'], away: [...KITCHEN, 'bed'] }, 'Night stand': { near: ['bed'], away: KITCHEN }, 'Floor lamp': { near: ['sofa'], away: KITCHEN },
  Toilet: { near: ['tub', 'vanity'], away: ['bed', 'sofa', 'table', ...KITCHEN], up: true }, 'Bathroom vanity': { near: ['toilet', 'tub'], away: ['bed', 'sofa', ...KITCHEN], up: true }, Bathtub: { near: ['toilet', 'vanity'], away: ['sofa', 'table', ...KITCHEN], up: true },
}
const mid = (q: Point[]): Point => [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length]
/** How far a spot is from the edge of a thing. */
export const off = (i: Item, [x, z]: Point) => { const [u, v] = turned(0, 0, -i.turn, [x - i.x, z - i.z]); return Math.hypot(Math.max(0, Math.abs(u) - i.w / 2), Math.max(0, Math.abs(v) - i.d / 2)) }

/** Where a thing out of the catalogue would go in a home that is furnished like this. More than one thing if it needs something to stand on; none if there is no room for it. */
export function placed(house: House, items: Item[], name: string): Item[] {
  const rules = rulesOf(house)
  const { BLOCKS, DOORS, DOORWAYS, SITE, ZONES } = house
  const model = CATALOGUE.find((m) => m.name === name)!
  const floors = FLOORS.filter((f) => ZONES.some((z) => z.layer === f))
  const walls = BLOCKS.filter((b) => b.kind === 'wall' && b.outline.length === 4)
  const panes = BLOCKS.filter((b) => b.kind === 'glass')
  /** What nobody may stand in the way of: doors, and both ends of the stairs. */
  const ways = (f: Floor): Point[] => [...DOORS.filter((d) => d.layer === f).map((d) => turned(d.x, d.z, d.closed, [d.width / 2, 0])), ...DOORWAYS.filter((d) => d.layer === f).map((d) => mid(d.outline)), ...BLOCKS.filter((b) => b.kind === 'tread' && FLOORS.indexOf(b.layer as Floor) >= FLOORS.indexOf(f) - 1).map((b) => mid(b.outline))]
  const lies = new Map(floors.map((f) => [f, ways(f)]))
  const boxed = new Map(floors.map((f) => [f, walls.filter((b) => b.layer === f).map((b) => ({ b, x0: Math.min(...b.outline.map((p) => p[0])), x1: Math.max(...b.outline.map((p) => p[0])), z0: Math.min(...b.outline.map((p) => p[1])), z1: Math.max(...b.outline.map((p) => p[1])) }))]))
  const wallAt = (f: Floor, [x, z]: Point, high: number) => { for (const o of boxed.get(f) ?? []) if (x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && o.b.low < high && o.b.high > high && inside(o.b.outline, x, z)) return true; return false }
  /** Whether one sees from one spot to the other: the same room, as far as anybody cares. */
  const sees = (f: Floor, y: number, a: Point, b: Point) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4); for (let i = 1; i < n; i++) if (wallAt(f, [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], y + 5)) return false; return true }
  /** A thing with more room in front of it, or all around. */
  const wider = (i: Item, room: number, round: boolean): Item => { if (round) return { ...i, w: i.w + room * 2, d: i.d + room * 2 }; const [x, z] = turned(i.x, i.z, i.turn, [0, room / 2]); return { ...i, x, z, d: i.d + room } }
  const free = (i: Item, room: number, round = false) => {
    if (rules.problem(i, items) || (room && rules.problem({ ...wider(i, room, round), y: i.y + 0.02 }, items))) return false
    if (outlineOf(i).some(([x, z]) => house.zone(i.layer, x, z)?.y !== i.y)) return false
    if (!lies.get(i.layer)!.every((p) => off(i, p) > (room ? 2.4 : 1.2))) return false
    // nor in the way of what stands there already
    return items.every((o) => o.layer !== i.layer || off(i, [o.x, o.z]) > 6 || !rules.problem(o, [...items, i]) || !!rules.problem(o, items))
  }
  const far = (i: Item, kinds: string[]) => {
    let least = Infinity
    for (const o of items) {
      if (!kinds.includes(o.kind)) continue
      const l = Math.hypot(o.x - i.x, o.z - i.z) + (o.layer === i.layer ? 0 : 50)
      if (l < least) least = Math.min(least, o.layer !== i.layer || sees(i.layer, i.y, [i.x, i.z], [o.x, o.z]) ? l : l + 16)
    }
    return least
  }
  const cost = (i: Item, { near, away = [], up, garage }: Way) => {
    const [to, from] = [far(i, near), far(i, away)]
    const [x, z] = turned(i.x, i.z, i.turn, [0, -i.d / 2 - 0.4])
    const dark = i.h > 3.3 && panes.some((b) => b.layer === i.layer && b.low < i.y + i.h && off({ ...i, x, z, d: 1 }, mid(b.outline)) < 1.4)
    // nobody goes down into a cellar to eat
    return (to === Infinity ? 0 : to) + Math.max(0, 15 - from) * 3 + (dark ? 25 : 0) + (i.layer === 'base' ? 30 : 0) + (up && i.layer !== 'up' && floors.includes('up') ? 25 : 0) + (garage ? Math.min(25, ...house.DEVICES.filter((o) => o.span).map((o) => Math.hypot(o.at[0] - i.x, o.at[1] - i.z))) : 0)
  }
  const best = (all: Item[], way: Way) => all.map((i) => ({ i, c: cost(i, way) })).sort((a, b) => a.c - b.c)

  /** Against some wall, as good as it gets. */
  function against(name: string, also: (i: Item) => boolean = () => true): Item | null {
    const model = CATALOGUE.find((m) => m.name === name)!
    const [w, d] = model.size
    const spots: Item[] = []
    for (const b of walls) {
      const f = b.layer as Floor
      if (!floors.includes(f)) continue
      const [p, q, r, t] = b.outline
      for (const [from, to, other] of [[p, q, t], [r, t, q]]) {
        const long = Math.hypot(to[0] - from[0], to[1] - from[1])
        if (long < 0.8) continue
        const [u, v] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long]
        // out of the wall, away from its other side
        const s = (other[0] - from[0]) * v - (other[1] - from[1]) * u > 0 ? -1 : 1
        const [nx, nz] = [v * s, -u * s]
        const n = Math.max(1, Math.floor(long / 0.75))
        for (let k = 0; k <= n; k++) {
          const [cx, cz] = [from[0] + (u * long * k) / n, from[1] + (v * long * k) / n]
          const turn = Math.round((((Math.atan2(-nx, nz) * 180) / Math.PI) + 360) * 10) / 10 % 360
          const i = rules.create(model, f, Math.round((cx + nx * (d / 2 + 0.06)) * 100) / 100, Math.round((cz + nz * (d / 2 + 0.06)) * 100) / 100, turn)
          // it stands in front of a wall from one end to the other, and not half before a door
          if (house.zone(f, i.x, i.z) && [-0.46, 0, 0.46].every((e) => wallAt(f, turned(i.x, i.z, turn, [e * w, -d / 2 - 0.25]), i.y + 1))) spots.push(i)
        }
      }
    }
    for (const room of [2.8, 1.8, 0]) { const found = best(spots, WAYS[name]).find(({ i }) => free(i, room) && also(i)); if (found) return found.i }
    return null
  }
  /** In the middle of a room, with chairs around it in mind. */
  function amid(): Item | null {
    const spots: Item[] = []
    for (const z of ZONES) {
      const [xs, zs] = [z.outline.map((p) => p[0]), z.outline.map((p) => p[1])]
      for (let x = Math.min(...xs) + 1; x < Math.max(...xs); x++) for (let y = Math.min(...zs) + 1; y < Math.max(...zs); y++) if (inside(z.outline, x, y)) for (const turn of [0, 90]) spots.push(rules.create(model, z.layer as Floor, Math.round(x * 4) / 4, Math.round(y * 4) / 4, turn))
    }
    for (const room of [2.6, 1.8, 0]) { const found = best(spots, WAYS[name]).find(({ i }) => free(i, room, true)); if (found) return found.i }
    return null
  }
  /** Behind the house, on its own grass. */
  function outside(): Item | null {
    const [cx, cz] = mid(SITE.house)
    const [sx, sz] = [house.HOUSE.start[0] - cx, house.HOUSE.start[1] - cz]
    const taken = [SITE.house, ...(SITE.more ?? []), ...(SITE.shed.length > 2 ? [SITE.shed] : []), ...SITE.solids.map(([, q]) => q), ...(SITE.apron ? [SITE.apron] : []), ...(SITE.grounds ?? []).filter(([kind]) => kind !== 'grass').map(([, q]) => q)].filter((q) => q.length > 2)
    const spots: { i: Item; c: number }[] = []
    for (let u = -80; u <= 80; u += 2) for (let v = -80; v <= 80; v += 2) {
      const i = rules.create(model, 'main', Math.round(cx + u), Math.round(cz + v))
      // the street is in front of it
      spots.push({ i, c: Math.hypot(u, v) + (u * sx + v * sz > 0 ? 60 : 0) })
    }
    return spots.sort((a, b) => a.c - b.c).find(({ i }) => {
      const around = outlineOf({ ...i, w: i.w + 6, d: i.d + 6 })
      if (Math.abs(i.y) > 0.3 || house.zone('main', i.x, i.z) || (SITE.lot && !around.every((p) => inside(SITE.lot!, ...p)))) return false
      if (taken.some((q) => around.some((p) => inside(q, ...p)) || q.some((p) => off(i, p) < 3))) return false
      if ([...SITE.trees, ...SITE.shrubs].some(([x, z, r]) => off(i, [x, z]) < Math.min(r, 3) + 1.5)) return false
      return !rules.problem({ ...i, w: i.w + 5, d: i.d + 5 }, items)
    })?.i ?? null
  }
  const seat = (to: Item): Item[] => {
    for (let k = 1.5; k < 4.4; k += 0.25) {
      const [x, z] = turned(to.x, to.z, to.turn, [0, k])
      const i = { ...rules.create(CATALOGUE.find((m) => m.name === 'Desk chair')!, to.layer, x, z, (to.turn + 180) % 360) }
      if (!rules.problem(i, items) && Math.abs(i.y - to.y) < 4) return [i]
    }
    return []
  }

  if (name === 'Desk chair') return items.filter((i) => i.kind === 'monitor').flatMap(seat).slice(0, 1)
  if (name === 'Monitor on a foot') {
    const own = items.find((i) => DESKS.includes(i.kind) && !items.some((o) => o !== i && Math.abs(o.y - i.y - i.h) < 0.3 && o.h > 0.8 && off(i, [o.x, o.z]) === 0))
    const desk = own ?? against('Desk', (i) => !!seat(i).length) ?? against('Desk')
    if (!desk) return []
    // in the middle, or as close to it as what stands there leaves room for
    const on = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2].filter((u) => Math.abs(u) + model.size[0] / 2 <= desk.w / 2 || !u).map((u) => { const [x, z] = turned(desk.x, desk.z, desk.turn, [u, 0.55 - desk.d / 2]); return { ...rules.create(model, desk.layer, x, z, desk.turn), y: Math.round((desk.y + desk.h) * 100) / 100 } })
    return [...(own ? [] : [desk]), on.find((i) => !rules.problem(i, items)) ?? on[0]]
  }
  const one = name.startsWith('Raised bed') ? outside() : WAYS[name]?.free ? amid() : WAYS[name] ? against(name) : null
  return one ? [one] : []
}

/** What anybody has at home, in the order in which it looks for its spot. */
const USUAL: [name: string, kinds: string[]][] = [
  ['Fridge', ['fridge']], ['Range', ['range']], ['Kitchen sink', ['sink']], ['Dishwasher', ['dishwasher']], ['Dining table', ['table']], ['TV on a stand', ['television', 'screen']], ['Sofa', ['sofa']], ['Floor lamp', ['lamp']],
  ['Queen bed', ['bed']], ['Night stand', ['nightstand']], ['Dresser', ['dresser']], ['Bathtub', ['tub']], ['Bathroom vanity', ['vanity']], ['Toilet', ['toilet']], ['Washer', ['washer']], ['Dryer', ['dryer']],
]
/** A sofa that looks at the television, as close to it as people sit. */
function facing(house: House, items: Item[]): Item | null {
  const rules = rulesOf(house)
  const tv = items.find((i) => i.kind === 'television')
  const model = CATALOGUE.find((m) => m.name === 'Sofa')!
  if (tv) for (const far of [8, 9, 7, 10, 6]) {
    const [x, z] = turned(tv.x, tv.z, tv.turn, [0, far])
    const sofa = rules.create(model, tv.layer, Math.round(x * 100) / 100, Math.round(z * 100) / 100, (tv.turn + 180) % 360)
    if (sofa.y === rules.floorAt(tv.layer, tv.x, tv.z) && outlineOf(sofa).every(([u, v]) => house.zone(sofa.layer, u, v)) && !rules.problem({ ...sofa, w: sofa.w + 1, d: sofa.d + 1 }, items)) return sofa
  }
  return null
}
/** Two chairs at each long side of the table, as far as there is room. */
function chairs(house: House, items: Item[], table: Item): Item[] {
  const rules = rulesOf(house)
  const model = CATALOGUE.find((m) => m.name === 'Chair')!
  const long = table.w >= table.d
  const out: Item[] = []
  for (const side of [-1, 1]) for (const k of [-0.24, 0.24]) {
    const by = (long ? table.d : table.w) / 2 + 0.7
    const [x, z] = turned(table.x, table.z, table.turn, long ? [table.w * k, side * by] : [side * by, table.d * k])
    const look = Math.round((Math.atan2(-(table.x - x), table.z - z) * 180) / Math.PI / 90) * 90
    const chair = rules.create(model, table.layer, x, z, (look + 360) % 360)
    if (!rules.problem(chair, [...items, ...out].filter((i) => i !== table))) out.push(chair)
  }
  return out
}
/**
 * Furnishes a home that has little or nothing in it: a kitchen, somewhere to eat, a TV with a sofa, a bed, a bath, the laundry, and then
 * whatever the story still asks for. What there is stays, and nothing of it costs anything (priced.ts).
 */
export function outfit(house: House, items: Item[]): Item[] {
  const added: Item[] = []
  for (const [name, kinds] of USUAL) {
    const all = [...items, ...added]
    if (all.some((i) => kinds.includes(i.kind))) continue
    const sofa = name === 'Sofa' ? facing(house, all) : null
    const some = sofa ? [sofa] : placed(house, all, name)
    added.push(...some)
    if (name === 'Dining table' && some[0]) added.push(...chairs(house, [...all, ...some], some[0]))
  }
  added.push(...fill(house, [...items, ...added]).added)
  // and what is small enough to stand on the rest of it
  for (const name of ['Smart clock', 'Router']) {
    const small = CATALOGUE.find((m) => m.name === name)!
    const all = [...items, ...added]
    if (all.some((i) => i.kind === small.kind) || house.DEVICES.some((d) => d.kind === small.kind)) continue
    const by = all.find((i) => i.kind === (name === 'Router' ? 'monitor' : 'nightstand'))
    const on = by && perched(rulesOf(house).create(small, by.layer, by.x, by.z), all)
    if (on) added.push(on)
  }
  return added
}

/** All that is missing in a home, one after the other, and what there was no room for. */
export function fill(house: House, items: Item[]): { added: Item[]; left: Lack[] } {
  const added: Item[] = []
  const tried = new Set<string>()
  for (let n = 0; n < 24; n++) {
    const next = lacks(house.plan, [...items, ...added]).find((l) => l.add && !tried.has(l.id))
    if (!next) break
    const some = placed(house, [...items, ...added], next.add!)
    if (!some.length) tried.add(next.id)
    // three things with a plug may take three of them
    added.push(...some)
  }
  return { added, left: lacks(house.plan, [...items, ...added]) }
}
