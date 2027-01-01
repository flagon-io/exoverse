/** Houses for the tests of their roofs, and what must never be wrong with one. */
import { cells, spotIn, within } from '../base/cells'
import { readBlueprint } from './blueprint.schema'
import { type Form, readForm, type Roof } from './form'
import { form } from './forming'
import { type House, raise, underRoofs } from './house'
import type { Point } from './plan'

/** A house over an outline, with a storey over a part of it if there is one. */
export function houseOver(ring: Point[], roofs: Partial<Roof>[], storey?: Point[], spots: Record<string, Point> = {}): Form {
  const corners: Record<string, Point> = Object.fromEntries([...ring.map((p, i) => [`c${i}`, p]), ...(storey ?? []).map((p, i) => [`u${i}`, p]), ...Object.entries(spots)])
  const around = (k: string, q: Point[]) => [...q.keys(), 0].map((i) => `${k}${i}`)
  return readForm({
    format: 'exoverse-home', version: 1, name: 'Under a roof', units: 'ft', things: [], devices: [], decks: [], steps: [], posts: [], rails: [], solids: [], site: { plants: [], fences: [], gates: [], solids: [] }, start: { at: [0, 60], turn: 0 },
    buildings: [{
      id: 'house', at: [0, 0], turn: 0, usual: { sill: 2.8, head: 6.8, door: 6.8 }, levels: [{ id: 'main', floor: 1, height: 9 }, ...(storey ? [{ id: 'up', floor: 11, height: 8 }] : [])], corners,
      walls: [{ id: 'low', level: 'main', path: around('c', ring), thick: 0.5 }, ...(storey ? [{ id: 'high', level: 'up', path: around('u', storey), thick: 0.5 }] : [])], lines: [], openings: [], stairs: [],
      rooms: [{ id: 'hall', level: 'main', at: spotIn({ outline: ring, holes: [] }) }, ...(storey ? [{ id: 'attic', level: 'up', at: spotIn({ outline: storey, holes: [] }) }] : [])],
      roofs: roofs.map((r, i) => ({ id: `roof ${i + 1}`, level: 'main', kind: 'gable', pitch: 6, eave: 1.2, ...r })) as Roof[],
    }],
  })
}
export const box = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
export const at = (house: House, [x, z]: Point) => house.ROOFS.filter((r) => within(r.outline, [x, z])).map((r) => r.height(x, z)).sort((a, b) => a - b)

/** Everything that must never be: a wall that comes out of a roof, a roof in a room, two in one place, and a hole between them. */
export function faults(f: Form): string[] {
  const { plan, problems } = form(f)
  const out = problems.map((p) => `${p.at}: ${p.say}`)
  const house = raise(readBlueprint(plan))
  const { BLOCKS, GABLES } = underRoofs(house)
  const say = (what: string, p: Point, ...n: number[]) => void out.push(`${what} at ${p.map((v) => v.toFixed(2))}: ${n.map((v) => v.toFixed(2)).join(' ')}`)
  // walls: where a roof goes over both of their faces, they are under it
  const passes = (what: string, a: Point, b: Point, low: number, high: number) => {
    const [h, k] = [at(house, a), at(house, b)].map((all) => all.filter((y) => y > low + 0.4))
    if (h.length && k.length && Math.max(h[0], k[0]) < high - 0.01) say(what, a, h[0], k[0], high)
  }
  for (const w of BLOCKS) if (w.kind === 'wall' && w.outline.length === 4) {
    const [p, q, r, t] = w.outline
    const long = Math.hypot(q[0] - p[0], q[1] - p[1])
    // not where it ends around a corner
    for (const s of [0.7 / long, 0.35, 0.5, 0.65, 1 - 0.7 / long]) if (s > 0 && s < 1) passes('wall', [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s], [t[0] + (r[0] - t[0]) * s, t[1] + (r[1] - t[1]) * s], w.low, w.high)
  }
  for (const [line] of GABLES) line.slice(1).forEach((q, i) => {
    const p = line[i]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    const n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]
    for (const s of [0.05, 0.3, 0.5, 0.7, 0.95]) {
      const [x, z, low, high] = [0, 1, 2, 3].map((j) => p[j] + (q[j] - p[j]) * s)
      const [h, k] = [0.12, -0.12].map((o) => at(house, [x + n[0] * o, z + n[1] * o]).filter((y) => y > low + 0.7))
      if (h.length && k.length && Math.max(h[0], k[0]) < high - 0.02 - Math.abs(high - low) * 0.02) say('gable', [x, z], h[0], k[0], high)
    }
  })
  const b = f.buildings[0]
  const bare = b.roofs.some((r) => r.kind === 'none')
  const all = house.ZONES.flatMap((z) => z.outline)
  const [x0, x1, z0, z1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))]
  const inside = (p: Point) => house.ZONES.some((z) => within(z.outline, p))
  const steepest = Math.max(...b.roofs.map((r) => (r.pitch ?? 0) / 12), 1)
  const closed = (p: Point, q: Point, h: number) => GABLES.some(([line]) => line.slice(1).some((d, i) => {
    const c = line[i]
    const side = (o: Point) => (d[0] - c[0]) * (o[1] - c[1]) - (d[1] - c[1]) * (o[0] - c[0])
    const [ux, uz] = [d[0] - c[0], d[1] - c[1]]
    const k = ((p[0] - c[0]) * ux + (p[1] - c[1]) * uz) / (ux * ux + uz * uz)
    return side(p) * side(q) <= 0 && k > -0.02 && k < 1.02 && c[3] + (d[3] - c[3]) * k > h - 0.6
  }))
  for (let x = x0 + 0.113; x < x1; x += 0.871) for (let z = z0 + 0.127; z < z1; z += 0.793) {
    const p: Point = [x, z]
    if (!inside(p)) continue
    const here = at(house, p)
    // a chink of an inch in a corner is none
    if (!here.length) { if (!bare && [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].every(([u, v]) => !at(house, [x + u, z + v]).length)) say('hole', p); continue }
    const close = (all: number[]) => all.some((h, i) => i > 0 && h - all[i - 1] < 0.1)
    if (close(here) && close(at(house, [x + 0.6, z])) && close(at(house, [x, z + 0.6]))) say('two in one place', p, ...here)
    for (const zone of house.ZONES) if (within(zone.outline, p)) for (const h of here) if (h < zone.ceiling - 0.01 && h > zone.y) say('in a room', p, h, zone.ceiling)
    // to the next spot there is no jump, or a wall in it
    for (const q of [[x + 0.1, z], [x, z + 0.1]] as Point[]) {
      if (house.ZONES.filter((o) => o.layer === 'up').some((o) => within(o.outline, p) !== within(o.outline, q))) continue
      const next = inside(q) ? at(house, q) : null
      // the lowest one is what one sees from inside: over that there are only eaves
      const [h, k] = [here[0] ?? 10, next?.[0] ?? 10]
      const ceiling = Math.max(...house.ZONES.filter((o) => within(o.outline, p)).map((o) => o.ceiling))
      if ((next ? Math.abs(h - k) > 0.1 * steepest + 0.05 : h > ceiling + 0.1 * steepest + 0.5) && !closed(p, q, next ? Math.max(h, k) : h)) say('open', p, h, k)
    }
  }
  return out
}

/** Whatever somebody puts together: rooms added to a house, parts with their own roofs, and a storey over some of it. */
export function dice(seed: number) {
  let s = seed
  const roll = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 5; i++) roll()
  const n = (from: number, to: number) => from + Math.floor(roll() * (to - from + 1))
  const [w, d] = [n(22, 46), n(16, 30)]
  // a house, and what was built on to its sides
  let ring = box(0, 0, w, d)
  const rooms: Point[][] = [ring]
  for (let k = n(0, 2); k--; ) {
    const [a, long, deep, side] = [n(0, w - 12), n(10, 18), n(6, 20), n(0, 1)]
    const q = side ? box(a, d, Math.min(w, a + long), d + deep) : box(a, -deep, Math.min(w, a + long), 0)
    const all = cells([ring, q].flatMap((o) => o.map((p, i): [Point, Point] => [p, o[(i + 1) % o.length]]))).around
    if (all.length !== 1 || rooms.slice(1).some((r) => (r[0][1] < 0) === (q[0][1] < 0))) continue
    ring = all[0].toReversed()
    rooms.push(q)
  }
  const kinds = ['gable', 'hip', 'shed', 'flat', 'gable', 'hip'] as const
  const like = (): Partial<Roof> => ({ kind: kinds[n(0, 5)], pitch: n(2, 12), eave: n(0, 2) * 0.7, ...(roll() < 0.25 && { up: n(1, 4) }), ...(roll() < 0.3 && { falls: (['back', 'right', 'front', 'left'] as const)[n(0, 3)] }), ...(roll() < 0.2 && { ridge: (['x', 'z'] as const)[n(0, 1)] }), ...(roll() < 0.3 && { gutters: true }) })
  const storey = roll() < 0.45 ? (roll() < 0.5 ? box(0, 0, w, d) : box(n(0, 6), n(0, 5), w - n(0, 6), d - n(0, 5))) : undefined
  const corners: Record<string, Point> = {}
  const own = rooms.slice(1).flatMap((q, k): Partial<Roof>[] => { if (roll() < 0.4) return []; q.forEach((p, i) => { corners[`r${k} ${i}`] = p }); return [{ ...like(), corners: q.map((_, i) => `r${k} ${i}`) }] })
  // and a corner that isn't square
  if (!own.length && !storey && roll() < 0.6) ring = ring.map(([x, z], i): Point => (i === 0 ? [x - 3, z - 2] : [x, z]))
  return houseOver(ring, [...own, like(), ...(storey ? [{ ...like(), level: 'up' }] : [])], storey, corners)
}
