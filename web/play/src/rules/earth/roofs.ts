/** What to call a roof that stands on posts: the map mostly has no more to say than that it is one. It goes by what is under it and beside it. */
import { inside } from '../home/house'
import { edge } from '../home/plots'
import { area, type Area, type Building, middle, type Road } from './tile'

export function roofName(b: Pick<Building, 'outline' | 'trade'>, near: { areas: Area[]; ways: Road[] }): string {
  if (b.trade === 'fuel') return 'A gas station'
  const at = middle(b.outline)
  const on = (kind: Area['kind']) => near.areas.some((a) => a.kind === kind && inside(a.outline, ...at))
  const size = Math.abs(area(b.outline))
  const beside = (kinds: Road['kind'][], far: number) => near.ways.some((w) => kinds.includes(w.kind) && edge(w.line, ...at) < w.width / 2 + far)
  if (on('parking') || beside(['lane'], 14)) return size > 300 ? 'A carport' : 'A shelter'
  if (size < 260 && beside(['street', 'main'], 24)) return 'A bus shelter'
  if (on('lawn') || on('sand')) return 'A picnic shelter'
  if (size > 6000) return 'An open hall'
  return 'A shelter'
}
