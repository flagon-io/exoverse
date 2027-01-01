/**
 * The moon mine: one place for everybody, a short walk from the wreck, where each player only sees how far they have got themselves.
 * All that is kept for somebody is how much of it is built and when the crate was last emptied. What is in it is worked out when
 * somebody looks, so nothing has to run for anybody. Time is in seconds. The plan behind it is in docs/progression.md.
 */
import { TANK } from '../things/fluids'
import { count, covers, type Load, plus } from '../things/goods'
import { MINED, POCKETS, type Story, wants } from '../story/story'

export type Repair = 'drill' | 'cart' | 'press' | 'line'
/** What has to be repaired, in that order, and what comes into the crate from then on. All of the parts lie around up there, in the stones. */
export const MINE: { id: Repair; name: string; say: string; cost: Load; fills: 'metal' | 'charge'; /** Seconds for one. */ every: number; holds: number }[] = [
  { id: 'drill', name: 'The drill', say: 'It has been stuck for years, and it is not sorry', cost: { rock: 20, metal: 10 }, fills: 'metal', every: 90, holds: 20 },
  { id: 'cart', name: 'The cart', say: 'Three wheels, and a place for a fourth', cost: { rock: 30, metal: 16 }, fills: 'metal', every: 30, holds: 60 },
  { id: 'press', name: 'The press', say: 'Tilda gave up on it. There is a dent in the shape of her shoe', cost: { metal: 24, crystal: 4 }, fills: 'charge', every: 300, holds: 12 },
  { id: 'line', name: 'The line home', say: 'A very long hose. One end is here', cost: { metal: 30, crystal: 6 }, fills: 'metal', every: 20, holds: 90 },
]
/** What was in the crate already when the drill began to turn. */
export const LEFT = 10
/** What comes next, or nothing once all of it runs. */
export const broken = (s: Story) => MINE[s.mine.built] ?? null
/** What is in the crate. */
export function crate(s: Story, now: number): { what: 'metal' | 'charge'; many: number; holds: number } | null {
  const m = MINE[s.mine.built - 1]
  return m ? { what: m.fills, many: Math.min(m.holds, Math.floor(Math.max(0, now - s.mine.at) / m.every)), holds: m.holds } : null
}
/** Seconds until the next one is in the crate, and until it is full. Nothing while it stands still. */
export function crateIn(s: Story, now: number): { next: number; full: number } | null {
  const [m, c] = [MINE[s.mine.built - 1], crate(s, now)]
  if (!m || !c || c.many >= c.holds) return null
  const been = Math.max(0, now - s.mine.at)
  return { next: m.every - (been % m.every), full: m.holds * m.every - been }
}
/** Takes as much out of the crate as one can carry. The rest stays in it. */
export function empty(s: Story, now: number): { story: Story; many: number } | null {
  const c = crate(s, now)
  if (!c) return null
  const { every } = MINE[s.mine.built - 1]
  const many = Math.min(c.many, Math.max(0, c.what === 'charge' ? TANK - (s.tank.charge ?? 0) : POCKETS - count(s.goods)))
  if (!many) return null
  // a full one has stood still for a while, any other goes on where it was
  const at = c.many === c.holds ? now - (c.many - many) * every : s.mine.at + many * every
  const story = { ...s, mine: { ...s.mine, at } }
  return { story: c.what === 'charge' ? { ...story, tank: { ...s.tank, charge: (s.tank.charge ?? 0) + many } } : { ...story, goods: plus(s.goods, { metal: many }) }, many }
}
/** Repairs what comes next, with what is in one's pockets, while a quest asks for it. Whatever was in the crate is handed over first. */
export function mend(s: Story, what: Repair, now: number): Story | null {
  const m = broken(s)
  if (m?.id !== what || !wants(s, `mine:${what}`) || !covers(s.goods, m.cost)) return null
  const paid = { ...s, goods: plus(s.goods, m.cost, -1) }
  const next = empty(paid, now)?.story ?? paid
  return { ...next, mine: { built: s.mine.built + 1, at: s.mine.built ? now : now - LEFT * m.every } }
}
/** Whether all of it runs. From then on nobody counts charges any more. */
export const endless = (s: Pick<Story, 'mine'>) => s.mine.built >= MINED
export const fuelled = (s: Pick<Story, 'mine' | 'tank'>) => endless(s) || (s.tank.charge ?? 0) > 0
/** Uses up a charge, for a blue door or the ring in the lab. */
export const burn = (s: Story): Story | null => (endless(s) ? s : fuelled(s) ? { ...s, tank: { ...s.tank, charge: s.tank.charge! - 1 } } : null)
