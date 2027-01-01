/**
 * What belongs against a wall goes there by itself, with its back to it, once it is dragged near one. Sinks look further for theirs, for
 * they make no sense anywhere else. Rules only: the Editor asks while somebody drags.
 */
import { off } from './fill'
import { type House, inside, turned } from './house'
import { HOLDS, type Item, outlineOf } from './layout'
import type { Point } from './plan'

const WET = ['sink', 'laundrysink', 'vanity']
const BACKED = [...WET, 'fridge', 'range', 'dishwasher', 'washer', 'dryer', 'cabinet', 'pantry', 'toilet', 'tub', 'bed', 'dresser', 'wardrobe', 'shelves', 'whitecase', 'bookcase', 'sideboard', 'hallstand', 'linen', 'toteshelf', 'toolchest', 'garagecab', 'garagedesk', 'shedbase', 'console', 'tvstand', 'television', 'desk', 'darkdesk', 'standdesk', 'piano', 'grandclock']
/** Skirting boards, and plans drawn by hand. */
const AIR = 0.03
type Side = { from: Point; along: Point; long: number; /** Into the room. */ out: Point }

const HOSTS: Record<string, string[]> = { television: ['tvstand', 'sideboard', 'dresser'], monitor: ['desk', 'darkdesk', 'standdesk', 'desktop', 'garagedesk', 'worktable'] }
/** And what is small enough to share it, beside whatever is there already. */
const SHARES: Record<string, string[]> = { smartclock: ['nightstand', 'dresser', 'sidetable', 'table', 'desk', 'sideboard', 'console'], router: ['desk', 'darkdesk', 'standdesk', 'desktop', 'sideboard', 'console', 'table', 'dresser', 'garagedesk', 'worktable'] }
/** The free corner of something to stand on, close by. */
function beside<I extends Item>(i: I, all: readonly Item[]): I | null {
  const kinds = SHARES[i.kind]
  const hosts = all.filter((o) => kinds.includes(o.kind) && o.layer === i.layer).sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || Math.hypot(a.x - i.x, a.z - i.z) - Math.hypot(b.x - i.x, b.z - i.z))
  for (const o of hosts) {
    const [a, b] = [(o.w - i.w) / 2 - 0.06, (o.d - i.d) / 2 - 0.08]
    if (a < 0 || b < 0) continue
    for (const [u, v] of [[a, b], [-a, b], [a, -b], [-a, -b], [0, b], [0, 0]]) {
      const [x, z] = turned(o.x, o.z, o.turn, [u, v]).map((n) => Math.round(n * 1000) / 1000)
      const y = Math.round((o.y + o.h) * 100) / 100
      const at = { ...i, x, z, y, turn: o.turn }
      const near = Math.hypot(i.w, i.d) / 2
      if (!all.some((s) => s !== o && s.key !== i.key && s.layer === i.layer && s.y < y + i.h && s.y + s.h > y + 0.05 && off(s, [x, z]) < near)) return at
    }
  }
  return null
}
/** Onto what a screen goes that somebody asks for: the cabinet or desk closest by that has none yet. */
export function perched<I extends Item>(i: I, all: readonly Item[]): I | null {
  if (SHARES[i.kind]) return beside(i, all)
  const kinds = HOSTS[i.kind]
  const free = all.filter((o) => kinds?.includes(o.kind) && o.layer === i.layer && o.w > i.w - 0.6 && !all.some((s) => ['television', 'monitor'].includes(s.kind) && s.layer === o.layer && off(o, [s.x, s.z]) < 0.1))
  const [o] = free.sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || Math.hypot(a.x - i.x, a.z - i.z) - Math.hypot(b.x - i.x, b.z - i.z))
  return o ? { ...i, x: o.x, z: o.z, y: o.y + o.h, turn: o.turn } : null
}

/** A thing that was moved, and all that stands on it. */
export function carried(was: Item | undefined, now: Item, all: readonly Item[]): Item[] {
  if (!was || was.h < 0.15 || was.layer !== now.layer) return [now]
  const top = was.y + was.h
  const over = was.kind === 'worktop' ? ((q) => (o: Item) => inside(q, o.x, o.z))(outlineOf(was)) : (o: Item) => off(was, [o.x, o.z]) < 0.01
  const on = all.filter((o) => o.key !== now.key && o.layer === was.layer && (Math.abs(o.y - top) < 0.1 || (was.kind === 'worktop' && o.kind === 'sink' && Math.abs(o.y + o.h - top) < 0.7)) && over(o))
  const held = new Set(HOLDS.includes(was.kind) ? all.filter((o) => o.key !== now.key && !on.includes(o) && o.layer === was.layer && o.h < was.h && o.y >= was.y && o.y < top - 0.1 && off(was, [o.x, o.z]) < 0.01) : [])
  const by = now.turn - was.turn
  return [now, ...[...on, ...held].flatMap((o) => {
    const [u, v] = turned(0, 0, -was.turn, [o.x - was.x, o.z - was.z])
    const [x, z] = turned(now.x, now.z, now.turn, [u, v]).map((n) => Math.round(n * 1000) / 1000)
    return carried(o, { ...o, x, z, y: o.y + now.y - was.y + (held.has(o) ? 0 : now.h - was.h), turn: (((o.turn + by) % 360) + 360) % 360 }, all)
  })]
}

/** Whether it stands in the way of a door. */
export const barred = ({ DOORS }: Pick<House, 'DOORS'>, i: Item) => i.y < 6 && i.h > 0.15 && DOORS.some((d) => { if (d.layer !== i.layer) return false; const at = turned(d.x, d.z, d.closed, [d.width / 2, 0]); return off(i, at) < Math.max(2.2, d.width / 2 + 0.5) })

export function backed(house: Pick<House, 'BLOCKS'>) {
  const sides = new Map<string, (Side & { low: number; high: number })[]>()
  for (const b of house.BLOCKS) {
    if (b.kind !== 'wall' || b.outline.length !== 4) continue
    const [mx, mz] = [0, 1].map((k) => b.outline.reduce((s, p) => s + p[k], 0) / 4)
    const all = sides.get(b.layer) ?? []
    for (const [i, p] of b.outline.entries()) {
      const q = b.outline[(i + 1) % 4]
      const long = Math.hypot(q[0] - p[0], q[1] - p[1])
      if (long < 0.8) continue
      const along: Point = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
      const way = Math.sign((mx - p[0]) * along[1] - (mz - p[1]) * along[0]) || 1
      all.push({ from: p, along, long, out: [-along[1] * way, along[0] * way], low: b.low, high: b.high })
    }
    sides.set(b.layer, all)
  }
  /** How far a spot is before a side, and how far along it. */
  const seen = (s: Side, x: number, z: number) => { const [u, v] = [x - s.from[0], z - s.from[1]]; return { off: u * s.out[0] + v * s.out[1], k: u * s.along[0] + v * s.along[1] } }
  return <I extends Item>(i: I): I => {
    // a television on a cabinet goes by the cabinet
    if (!BACKED.includes(i.kind)) return i
    const here = (sides.get(i.layer) ?? []).filter((s) => s.low < i.y + 1.2 && s.high > i.y + 1)
    const reach = WET.includes(i.kind) ? 3 : 1.25
    let best: { s: Side; gap: number } | null = null
    for (const s of here) {
      const { off, k } = seen(s, i.x, i.z)
      const gap = off - i.d / 2
      if (off > 0 && gap < reach && k > 0 && k < s.long && (!best || gap < best.gap)) best = { s, gap }
    }
    if (!best) return i
    const { s: { out }, gap } = best
    const turn = [1, -1].map((g) => (((g * Math.atan2(out[0], out[1]) * 180) / Math.PI) + 360) % 360).find((t) => { const [u, v] = turned(0, 0, t, [0, 1]); return u * out[0] + v * out[1] > 0.999 }) ?? i.turn
    let [x, z] = [i.x - out[0] * (gap - AIR), i.z - out[1] * (gap - AIR)]
    // and out of the wall beside it
    for (const s of here) {
      if (Math.abs(s.out[0] * out[0] + s.out[1] * out[1]) > 0.1) continue
      const { off, k } = seen(s, x, z)
      const by = off - i.w / 2
      if (off > 0 && by < 0.25 && k > -i.d / 2 && k < s.long + i.d / 2) { x -= s.out[0] * (by - AIR); z -= s.out[1] * (by - AIR) }
    }
    const tidy = (n: number) => Math.round(n * 1000) / 1000
    return { ...i, x: tidy(x), z: tidy(z), turn: tidy(turn) }
  }
}
