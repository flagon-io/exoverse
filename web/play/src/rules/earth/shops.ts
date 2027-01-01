/**
 * The shops there really are around a place, under names of our own. What a building is, is on the map; whose it is stays there:
 * a page never gets to know the real name, only what we call it.
 */
import { brandOf, type Trade, TRADES, tradeOf } from './brands'
import type { Point } from '../home/plan'
import { dice } from '../base/rough'
import { type Element, middle } from './tile'
import { signsOf, tradeAt } from './whose'

export type { Trade }
export { TRADES, tradeOf }

export const FRONT = ['Golden', 'Corner', 'Lucky', 'Old Mill', 'Blue Door', 'Two Crows', 'Sunny Side', 'Paper Moon', 'Honest', 'Little Giant', 'Third', 'Left Hand', 'Copper Kettle', 'Wobbly']
/** What we call it, by its sign (whose.ts), and for what is nobody's shop by its number. The same building always has the same one. */
export function ours(id: number, trade: Trade, sign = 0): string {
  const roll = dice(id)
  return brandOf(trade, sign)?.name ?? `${FRONT[Math.floor(roll() * FRONT.length)]} ${TRADES[trade]}`
}

/** A shop on the feet of its tile: the middle of it, and how far from there its walls are at most. */
export type Shop = { id: number; name: string; trade: Trade; at: Point; half: number }
/** The shops on a tile. here: whether a point belongs to it, as for everything else on the map. */
export function shopsOn(elements: Element[], place: (p: { lat: number; lon: number }) => Point, here: (p: Point) => boolean): Shop[] {
  const signs = signsOf(elements, place)
  return elements.flatMap((e): Shop[] => {
    const trade = tradeAt(e)
    if (!trade) return []
    // the building of a gas station is the one to walk into, and not the roof over the pumps
    if (e.tags?.building === 'roof' && trade !== 'fuel') return []
    const points = e.geometry?.map(place) ?? (e.lat !== undefined ? [place(e as { lat: number; lon: number })] : [])
    if (!points.length) return []
    const at = points.length > 2 ? middle(points) : points[0]
    if (!here(at) || !at.every(Number.isFinite)) return []
    return [{ id: e.id, name: ours(e.id, trade, signs.get(e)), trade, at: at.map((v) => Math.round(v * 10) / 10) as Point, half: Math.round(Math.max(6, ...points.map((p) => Math.hypot(p[0] - at[0], p[1] - at[1])))) }]
  })
}
