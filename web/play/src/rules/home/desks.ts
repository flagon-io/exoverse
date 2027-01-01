/** Desks that go up and down, with everything on them. */
import { drives } from '../things/vehicles'
import { parts } from './furniture'
import { type Block, footprint, turned } from './house'
import type { Item } from './layout'
import type { Device, Point } from './plan'

/** How far one goes up, in feet, and how fast in a second. */
export const LIFT = 1.15
export const PACE = 0.42
export const rises = (kind: string) => kind === 'standdesk'

/** Where something is, as another thing has it. */
const from = (i: Item, x: number, z: number): Point => turned(0, 0, -i.turn, [x - i.x, z - i.z])
const over = (i: Item, x: number, z: number, more = 0) => { const [u, v] = from(i, x, z); return Math.abs(u) < i.w / 2 + more && Math.abs(v) < i.d / 2 + more }

/** What goes up with a desk: what stands on it, the shelf on its side, and the screens on an arm that is clamped to it. */
export function riders(desk: Item, items: Item[]): Item[] {
  const top = desk.y + desk.h
  const all = items.filter((i) => i.layer === desk.layer && i !== desk)
  const on = all.filter((i) => (i.kind === 'pcshelf' ? over(desk, i.x, i.z, 0.9) && i.y > desk.y && i.y < top : Math.abs(i.y - top) < 0.06 && over(desk, i.x, i.z)))
  const arms = on.filter((i) => i.kind === 'monitorarm')
  return [...on, ...all.filter((i) => i.kind === 'monitor' && !on.includes(i) && i.y > top && arms.some((a) => i.y < a.y + a.h && over(a, i.x, i.z, 0.8)))]
}
/** Whether a computer or the like stands on a desk or on the shelf at its side. */
export const carries = (desk: Item, on: Item[], d: Device) => (Math.abs(d.y - desk.y - desk.h) < 0.06 && over(desk, ...d.at)) || on.some((i) => i.kind === 'pcshelf' && over(i, ...d.at) && d.y >= i.y && d.y < i.y + i.h)

/** What is in the way at home while some of the desks are up. up: by the key of a desk, in feet. */
export function blocksWith(items: Item[], up: (key: string) => number): Block[] {
  const lifted = new Map(items.filter((i) => rises(i.kind)).flatMap((d) => riders(d, items).map((i) => [i.key, up(d.key)] as const)))
  return items.filter((i) => !drives(i.kind)).flatMap((i) => parts(i.kind, i.w, i.h, i.d, i.look, undefined, i.as).filter((p) => p.stop).map((p): Block => {
    const y = i.y + (lifted.get(i.key) ?? (p.lifts ? up(i.key) : 0))
    return { layer: i.layer, kind: 'thing', outline: footprint(p).map((q) => turned(i.x, i.z, i.turn, q)), low: y + p.y[0], high: y + p.y[1] }
  }))
}
