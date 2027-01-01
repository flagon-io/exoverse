/**
 * What in a home costs money: the big things that nobody needs. Everything else in the catalogue is free, and so is all that a quest ever asks
 * for (needs.ts). Placing one in a draft costs nothing. It is paid for when it becomes real: in the home one lives in, or when a draft becomes
 * that. From then on it is owned, and can stand in any home of whoever bought it. What a home came with belongs to that home, and is never
 * charged for. The server counts all of it by the same rules: internal/content/priced.go.
 */
import type { Item, Layout } from './layout'

/** kind: what it is in the catalogue. wide: only from so many feet on, since a small one is free. */
type Priced = { name: string; price: number; kinds: string[]; wide?: number }
export const PRICED = {
  // ---------- outside ----------
  deckchair: { name: 'Deck chair', price: 60, kinds: ['deckchair'] },
  hammock: { name: 'Hammock', price: 160, kinds: ['hammock'] },
  patioheater: { name: 'Patio heater', price: 190, kinds: ['patioheater'] },
  patiotable: { name: 'Patio table', price: 220, kinds: ['patiotable'] },
  hoop: { name: 'Basketball hoop', price: 240, kinds: ['hoop'] },
  swing: { name: 'Porch swing', price: 280, kinds: ['swing'] },
  firepit: { name: 'Fire pit', price: 320, kinds: ['firepit'] },
  trampoline: { name: 'Trampoline', price: 380, kinds: ['trampoline'] },
  swingset: { name: 'Swing set', price: 420, kinds: ['swingset'] },
  grill: { name: 'Pellet grill', price: 900, kinds: ['grill'] },
  pergola: { name: 'Pergola', price: 1400, kinds: ['pergola'] },
  hottub: { name: 'Hot tub', price: 2400, kinds: ['hottub'] },
  outdoorkitchen: { name: 'Outdoor kitchen', price: 2800, kinds: ['outdoorkitchen'] },
  sauna: { name: 'Sauna barrel', price: 3200, kinds: ['sauna'] },
  // ---------- inside ----------
  foam: { name: 'Sound panels', price: 120, kinds: ['foam'] },
  winerack: { name: 'Wine rack', price: 180, kinds: ['winerack'] },
  cattower: { name: 'Cat castle', price: 240, kinds: ['cattower'] },
  popcorn: { name: 'Popcorn cart', price: 260, kinds: ['popcorn'] },
  records: { name: 'Record player', price: 260, kinds: ['records'] },
  robodock: { name: 'Vacuum dock', price: 80, kinds: ['robodock'] },
  robovac: { name: 'Robot vacuum', price: 300, kinds: ['robovac'] },
  glasscase: { name: 'Glass cabinet', price: 340, kinds: ['glasscase'] },
  gamer: { name: 'Gaming chair', price: 350, kinds: ['gamer'] },
  orrery: { name: 'Orrery', price: 480, kinds: ['orrery'] },
  bigtv: { name: 'Large TV', price: 600, kinds: ['television', 'screen'], wide: 4.5 },
  telescope: { name: 'Telescope', price: 650, kinds: ['telescope'] },
  aquarium: { name: 'Aquarium', price: 850, kinds: ['aquarium'] },
  grandclock: { name: 'Grandfather clock', price: 900, kinds: ['grandclock'] },
  projector: { name: 'Projector and screen', price: 1100, kinds: ['projector'] },
  fireplace: { name: 'Fireplace', price: 1200, kinds: ['fireplace'] },
  wallpc: { name: 'PC on the wall', price: 1300, kinds: ['wallpc'] },
  arcade: { name: 'Arcade cabinet', price: 1500, kinds: ['arcade'] },
  racks: { name: 'Server rack', price: 1500, kinds: ['serverrack', 'racks'] },
  piano: { name: 'Piano', price: 1600, kinds: ['piano'] },
  pool: { name: 'Pool table', price: 1800, kinds: ['pool'] },
  jukebox: { name: 'Jukebox', price: 1900, kinds: ['jukebox'] },
  // ---------- for those with too much of it ----------
  cannon: { name: 'Confetti cannon', price: 9500, kinds: ['cannon'] },
  fountain: { name: 'Fountain with a fish on it', price: 14_000, kinds: ['fountain'] },
  gardenmoon: { name: 'Moon for the garden', price: 85_000, kinds: ['gardenmoon'] },
  statue: { name: 'Golden statue of you', price: 250_000, kinds: ['statue'] },
} satisfies Record<string, Priced>
export type PricedId = keyof typeof PRICED
export const ALL_PRICED = Object.keys(PRICED) as PricedId[]
const ROWS: [PricedId, Priced][] = ALL_PRICED.map((id) => [id, PRICED[id]])
/** How many of each. */
export type Many = Partial<Record<PricedId, number>>

/** What something counts as, or nothing if it is free. */
export const pricedAs = ({ kind, w }: Pick<Item, 'kind' | 'w'>): PricedId | null => ROWS.find(([, p]) => p.kinds.includes(kind) && w >= (p.wide ?? 0))?.[0] ?? null
export const priceOf = (i: Pick<Item, 'kind' | 'w'>) => { const id = pricedAs(i); return id ? PRICED[id].price : 0 }
export function countPriced(items: readonly Pick<Item, 'kind' | 'w'>[]): Many {
  const out: Many = {}
  for (const i of items) { const id = pricedAs(i); if (id) out[id] = (out[id] ?? 0) + 1 }
  return out
}
/** What there is to pay for: more than the home came with, and more than one owns. */
export type Owes = { all: { id: PricedId; name: string; many: number; price: number }[]; total: number }
export function owes(there: Many, came: Many, owned: Many): Owes {
  const all = ALL_PRICED.map((id) => ({ id, name: PRICED[id].name, many: Math.max(0, (there[id] ?? 0) - (came[id] ?? 0) - (owned[id] ?? 0)), price: PRICED[id].price })).filter((o) => o.many > 0)
  return { all, total: all.reduce((sum, o) => sum + o.many * o.price, 0) }
}
/** The same layout without what isn't paid for: the last ones that were put down go first. */
export function without(l: Layout, o: Owes): Layout {
  const left = new Map(o.all.map((x) => [x.id, x.many]))
  const added = l.added.toReversed().filter((i) => { const id = pricedAs(i); const n = id && left.get(id); if (!id || !n) return true; left.set(id, n - 1); return false }).toReversed()
  return { ...l, added }
}
