/**
 * Where the hatch goes that Tilda has built: wherever somebody at home likes, and as often as they like. This says of a spot whether there is
 * room for it, and if not, why; and where it is after the house has changed around it. Where nobody has put it yet, hatch.ts has a suggestion.
 */
import { any, before, HEAD, hits, look, middle, PAD, placed, shed, type Way, wayDown, type Yard } from './hatch'
import { type House, inside, rect } from './house'
import { type Item, outlineOf } from './layout'
import type { Floor, Point } from './plan'
import type { Drawn, Placed } from '../story/story'

/** What is known of the ground around a home: its lot, what is free for a suggestion, and what only the map or a car on the drive knows, in words. */
export type Ground = Yard & { why?: (x: number, z: number, y: number) => string }
export const WHY = {
  wall: 'A wall is in the way', door: 'Not in a doorway. You would step into it every morning', gate: 'A car has to get past here', stairs: 'Not on the stairs', car: 'There is a car on it', thing: 'Something stands in the way',
  locker: 'Your locker is in the way', opens: 'The locker would not open any more', tree: 'Something grows here', lot: 'That is not your lot', street: 'That is the street',
  edge: 'The floor ends here', stand: 'You could not get at it here', pit: 'There is nothing to put it on', wet: 'It would fill up', level: 'The ground is not level here', steep: 'It is too steep here', bare: 'It needs a wall behind all of it',
} as const

/** Half of it, shut, and half of it open on a wall, where the frame grows until somebody fits through; and how high its middle is there. */
export const [HALF, OPEN, MID] = [1.65, 2.65, 2.9]
/** One of these has to be free around one that lies down, for whoever comes out of it. */
const SIDES: Point[][] = [0, 90, 180, 270].map((t) => placed(rect(-1.1, HALF, 2.2, 1.9), 0, 0, t))
/** What nobody hangs a hatch on, although it stands. */
const NO_WALL = new Set(['fence', 'rail', 'post', 'newel', 'column', 'tread', 'step', 'slab', 'sill', 'glass', 'counter', 'chimney'])
/** Without a hatch in it: one that is drawn in a plan is a wish, and what counts is where it was put. */
export function bared(items: Item[]): Item[] {
  const own = items.find((i) => i.kind === 'hatch')
  if (!own) return items
  const all = items.filter((i) => i.kind !== 'hatch')
  wished.set(all, own)
  return all
}
const wished = new WeakMap<Item[], Item>()
/** And with it again, for whoever wants to know what the plan would like. */
export const wishing = (items: Item[]) => { const own = wished.get(items); return own ? [...items, own] : items }

/** Everything there is to say about the hatch in one home with these things in it. Making it takes a moment, and asking it does not. all: with the hatch of the plan, if it has one. */
export function digging(house: House, all: Item[], lockers: Item[], ground: Ground = {}, /** Where it would go, for whoever has worked that out already. */ guess?: Way) {
  const items = bared(all)
  const known = look(house, items)
  const { SITE, ZONES, PIT, TRUNKS } = house
  const lot = ground.lot ?? SITE.lot
  const solids = [...known.still, ...known.stuff].map((b) => ({ ...b, mid: middle(b.outline), r: 0 })).map((b) => ({ ...b, r: Math.max(...b.outline.map((p) => Math.hypot(p[0] - b.mid[0], p[1] - b.mid[1]))) }))
  const treads = [...house.TREADS.map((t) => ({ outline: t.outline, y: t.high })), ...known.still.filter((b) => b.kind === 'tread' || b.kind === 'step').map((b) => ({ outline: b.outline, y: b.high }))]
  const ways = [...known.doors.map((d) => ({ q: before(d, 1.35), y: d.y, why: WHY.door })), ...known.gates.map((d) => ({ q: before(d, 2.6), y: d.y, why: WHY.gate }))]
  const round = [...TRUNKS.map(([x, z, r]) => [x, z, r + 0.4] as const), ...SITE.shrubs.map(([x, z, r]) => [x, z, r * 0.8] as const)]
  const streets = (SITE.grounds ?? []).filter(([kind]) => kind === 'road' || kind === 'kerb').map(([, q]) => q)
  const floors = [...ZONES.map((z) => ({ q: z.outline, y: z.y })), ...(SITE.shed.length > 2 ? [{ q: SITE.shed, y: null }] : [])].filter(({ q }) => q.length > 2)
  /** The level of the floor there, if there is one that isn't the lawn. */
  const floorAt = (x: number, z: number, y: number) => floors.some((f) => (f.y === null ? y < 2.5 : Math.abs(f.y - y) < 0.6) && inside(f.q, x, z))
  const walls = known.still.filter((b) => !NO_WALL.has(b.kind) && b.high - b.low > 1.5)

  /** Why it can't go there, or nothing. */
  function why(d: Placed): string {
    return d.up ? whyUp(d) : whyFlat(d)
  }
  /** On the ground outside: whose that is, and what is there. */
  function whyOut(at: Point[], y: number): string {
    if (PIT.length > 2 && at.some((p) => inside(PIT, ...p))) return WHY.pit
    if (streets.some((s) => at.some((p) => inside(s, ...p)))) return WHY.street
    if (lot && lot.length > 2 && !at.every((p) => inside(lot, ...p))) return at.map((p) => ground.why?.(...p, y)).find((w) => w === WHY.street) ?? WHY.lot
    return ''
  }
  const named = (hit: { kind: string }[]) => (hit.some((b) => b.kind === 'car') ? WHY.car : hit.some((b) => b.kind === 'thing') ? WHY.thing : WHY.wall)
  /** Upright: a wall behind all of it, nothing on that wall, and room to stand in front. */
  function whyUp({ x, y, z, turn }: Drawn): string {
    const disc = placed(rect(-OPEN, 0.3, OPEN * 2, 0.3), x, z, turn)
    const front = placed(rect(-1.3, 0.4, 2.6, 3.4), x, z, turn)
    const feet = placed([[-1.2, 0.6], [1.2, 0.6], [0, 3.2]], x, z, turn)
    if (treads.some((t) => t.y > y - 1 && t.y < y + 5 && hits(front, t.outline))) return WHY.stairs
    for (const l of lockers) if (l.y < y + HEAD && l.y > y - 3) {
      if (hits(disc, outlineOf(l)) || hits(front, outlineOf(l))) return WHY.locker
      if (hits(disc, placed(rect(-1.5, l.d / 2, 3, 2), l.x, l.z, l.turn))) return WHY.opens
    }
    const door = ways.find((d) => Math.abs(d.y - y) < 2.5 && (hits(disc, d.q) || hits(front, d.q)))
    if (door) return door.why
    const back = walls.filter((b) => b.low < y + 5.5 && b.high > y + 0.3)
    for (let u = -2.5; u < 2.6; u += 0.625) for (const h of [0.5, MID, 5.4]) {
      const p = placed([[u, -0.12]], x, z, turn)[0]
      if (!back.some((w) => w.low <= y + h && w.high >= y + h && inside(w.outline, ...p))) return WHY.bare
    }
    const hit = solids.filter((s) => s.low < y + 5.6 && s.high > y + 0.3 && Math.hypot(s.mid[0] - x, s.mid[1] - z) < s.r + 5 && (hits(disc, s.outline) || hits(front, s.outline)))
    if (hit.length) return named(hit)
    const indoors = feet.filter((p) => floorAt(...p, y)).length
    if (indoors) return indoors < 3 ? WHY.edge : ''
    return y > 3 ? WHY.edge : whyOut(feet, y)
  }
  function whyFlat({ x, y, z, turn }: Drawn): string {
    const lid = placed(rect(-HALF, -HALF, HALF * 2, HALF * 2), x, z, turn)
    const q = lid
    const at = [...lid, [x, z] as Point]
    const indoors = at.filter(([u, v]) => floorAt(u, v, y)).length
    if (treads.some((t) => t.y > y - 1 && t.y < y + 5 && hits(lid, t.outline))) return WHY.stairs
    for (const l of lockers) if (l.y < y + HEAD && l.y > y - 3) {
      if (hits(q, outlineOf(l))) return WHY.locker
      if (hits(lid, placed(rect(-1.5, l.d / 2, 3, 2), l.x, l.z, l.turn))) return WHY.opens
    }
    // most of the house is nowhere near: this is asked while somebody walks around with it
    const solid = solids.filter((b) => b.low < y + HEAD && b.high > y + 0.16 && Math.hypot(b.mid[0] - x, b.mid[1] - z) < b.r + 5)
    const hit = solid.filter((b) => hits(q, b.outline))
    const door = ways.find((d) => Math.abs(d.y - y) < 2.5 && hits(lid, d.q))
    if (door) return door.why
    if (hit.length) return named(hit)
    if (indoors && indoors < at.length) return WHY.edge
    if (!indoors) {
      if (y > 3) return WHY.edge
      const no = whyOut(at, y)
      if (no) return no
      if (round.some(([u, v, r]) => inside(q, u, v) || q.some((p) => Math.hypot(p[0] - u, p[1] - v) < r))) return WHY.tree
    }
    const blocks = any(solid.map((b) => b.outline))
    if (SIDES.every((s) => blocks(placed(s, x, z, turn)))) return WHY.stand
    return ''
  }
  /** The same with what comes and goes: cars, fences, other people's houses. For whoever is about to put it down. */
  function whyNow(at: Placed): string {
    const no = why(at)
    if (no || !ground.why) return no
    const lid = placed(at.up ? rect(-1.3, 0.6, 2.6, 2.8) : rect(-HALF, -HALF, HALF * 2, HALF * 2), at.x, at.z, at.turn)
    for (const p of [...lid, ...lid.map((p, i) => middle([p, lid[(i + 1) % 4]])), middle(lid)]) { const w = ground.why(...p, at.y); if (w) return w }
    return ''
  }
  let first: Way | null = null
  /** Where it would go by itself: where the plan has one, if there is room, and else where there is. */
  const suggest = (): Way => {
    if (first) return first
    const own = guess ?? wayDown(house, all, ground)
    return (first = why(own.item) && (own.own || guess) ? wayDown(house, items, ground) : own)
  }
  const hut = shed(house)
  return {
    why, whyNow, suggest,
    /** How high whatever is put down there lies, for whoever only has the drawing. */
    rest(x: number, z: number, layer: Floor = 'main') {
      const room = house.zone(layer, x, z)
      return room ? room.y : layer === 'main' && hut?.has(x, z) ? hut.y : PAD
    },
    /** On which floor a spot is. */
    layerOf: ({ x, y, z }: Drawn): Floor => (['base', 'main', 'up'] as const).map((f) => ({ f, off: Math.abs((house.zone(f, x, z)?.y ?? 99) - y) })).sort((a, b) => a.off - b.off).find((o) => o.off < 1.5)?.f ?? 'main',
    /** Up on the wall that somebody looks at from there, as close to that spot as it goes. to: which way they look. */
    onWall(x: number, y: number, z: number, to: Point): Placed | null {
      let [best, found]: [number, Placed | null] = [1.4, null]
      for (const w of walls) {
        if (w.low > y + MID || w.high < y + MID) continue
        const [cx, cz] = middle(w.outline)
        for (const [i, [ax, az]] of w.outline.entries()) {
          const [bx, bz] = w.outline[(i + 1) % w.outline.length]
          const long = Math.hypot(bx - ax, bz - az)
          if (long < 1.2) continue
          const [ex, ez] = [(bx - ax) / long, (bz - az) / long]
          const side = Math.sign(-ez * ((ax + bx) / 2 - cx) + ex * ((az + bz) / 2 - cz)) || 1
          const [nx, nz] = [-ez * side, ex * side]
          if (nx * to[0] + nz * to[1] > -0.3) continue
          const k = Math.max(0, Math.min(long, (x - ax) * ex + (z - az) * ez))
          const [px, pz] = [ax + ex * k, az + ez * k]
          const far = Math.hypot(px - x, pz - z)
          if (far < best) [best, found] = [far, { x: px, y, z: pz, turn: (Math.atan2(-nx, nz) * 180) / Math.PI, up: true }]
        }
      }
      return found
    },
    /** How high the lid lies at a spot: on a floor, or a little over the grass. */
    high: (x: number, z: number, y: number) => (floorAt(x, z, y) ? y : PAD),
    /** Where it is after somebody has put it there: right there, or where there is room, if the house has changed since. */
    stands: (at: Placed): { at: Placed; moved: boolean } => {
      if (!why(at)) return { at, moved: false }
      const { x, y, z, turn } = suggest().item
      return { at: { x, y, z, turn }, moved: true }
    },
  }
}
export type Digging = ReturnType<typeof digging>
