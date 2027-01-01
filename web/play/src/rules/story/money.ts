/**
 * Where money comes from and where it goes. All of it is counted by the server, with the same rules: see deeds.ts, and
 * docs/progression.md for what money is for. Time is in seconds.
 */
import { ALL_GOODS, type Good, GOODS, type Load } from '../things/goods'
import type { Trade } from '../earth/brands'
import { dice } from '../base/rough'
import { open, PARTS, past, stepOf, type Story } from './story'
import type { OnPack } from '../things/pack'
import { RIDES, type Ride } from '../things/vehicles'

/** What pays when somebody does it, and the most that a single one of it can be worth. */
export const WORK = { parcel: 80, fare: 250, knock: 200, close: 5, letter: 12, bed: 20, prize: 130, gem: 25 } as const
export type Work = keyof typeof WORK
/** The most that all of it together pays in an hour. Nobody who really does it gets anywhere near. */
export const HOURLY = 3000
export const HOUR = 3600

export type Ware = Ride | OnPack
/** What the parts of the jetpack cost ready made, for whoever would rather pay than dig. */
export const READY: Record<OnPack, number> = { fins: 600, flame: 900, vanes: 3200, torch: 4000 }
/** What one can buy once and then has. */
export const WARES = { ...READY, ...Object.fromEntries((Object.keys(RIDES) as Ride[]).filter((r) => RIDES[r].price).map((r) => [r, RIDES[r].price])) } as Record<Ware, number>
export const isReady = (what: Ware): what is OnPack => what in READY
export const owns = (s: Story, what: Ware) => (isReady(what) ? s.kit.includes(what) : s.rides.includes(what))
/** Whether it can be bought at all: a part of the jetpack needs the jetpack, and the step before it. */
export const forSale = (s: Story, what: Ware) => !owns(s, what) && (!isReady(what) || (s.jetpack && (!PARTS[what].after || s.kit.includes(PARTS[what].after))))

// ---------- what a quest needs from a shop ----------
/** Things that are for sale while a quest asks for them. post: how much more it is by mail, for whoever has no such shop, or no car. */
export const ITEMS = { plug: { name: 'Spark plug', price: 60, post: 15, trades: ['hardware', 'garage', 'stuff', 'fuel', 'corner', 'groceries'] } } satisfies Record<string, { name: string; price: number; post: number; trades: Trade[] }>
export type ItemId = keyof typeof ITEMS
/** Whether the house has internet: not before the router has been turned off, and on again. */
export const connected = (s: Pick<Story, 'done'>) => s.done.includes('wifi')
/** What somebody has to buy right now, if anything. */
export const shopping = (s: Story): ItemId | null => (Object.keys(ITEMS) as ItemId[]).find((id) => open(s).some((q) => stepOf(s, q).step?.on.includes(`bought:${id}`))) ?? null

// ---------- the counter ----------
/** After so many of one good the clerk has seen enough of it, and pays a third. A day later it is news again. */
export const [TIRED, REST] = [60, 86_400]
/** How tired of something they are by now, from 0 to TIRED. */
export function tired(s: Story, g: Good, now: number): number {
  const [n, at] = s.worn[g] ?? [0, now]
  return Math.max(0, n - Math.floor((Math.max(0, now - at) * TIRED) / REST))
}
/** What they pay for so many of a good: a little less for each. */
export function offer(s: Story, g: Good, many: number, now: number): number {
  const was = tired(s, g, now)
  let sum = 0
  for (let i = 0; i < many; i++) sum += Math.max(TIRED / 2, (TIRED * 3) / 2 - was - i)
  return many > 0 ? Math.max(1, Math.floor((GOODS[g].worth * sum) / ((TIRED * 3) / 2))) : 0
}
export const offers = (s: Story, what: Load, now: number) => ALL_GOODS.reduce((sum, g) => sum + offer(s, g, what[g] ?? 0, now), 0)

// ---------- orders ----------
/** What people order, about how many of it, and which quest has to be behind somebody to get there. */
export const ORDERS: { good: Good; many: number; after?: string }[] = [
  { good: 'rock', many: 40 }, { good: 'fiber', many: 30 }, { good: 'metal', many: 16, after: 'wreck' }, { good: 'goo', many: 14, after: 'ship' }, { good: 'ice', many: 14, after: 'ship' },
  { good: 'ember', many: 10, after: 'ship' }, { good: 'crystal', many: 8, after: 'ship' }, { good: 'oddium', many: 2, after: 'camp' },
]
const WHO: Record<Good, [string, string][]> = {
  rock: [['A museum', 'Any rocks. Nobody has ever checked'], ['A man with a garden', 'His neighbor has better rocks. This has gone on for years'], ['A pet shop', 'They sell well, and never come back']],
  fiber: [['A knitting club', 'They meet on Thursdays, and they do not talk about it'], ['A cat', 'It has filled in the form itself'], ['A hotel', 'For the pillows. Do not ask which floor']],
  metal: [['A dentist', 'For a very large customer'], ['A bell maker', 'The last one rang before anybody hit it'], ['A bakery', 'The fork got stuck again']],
  goo: [['A school kitchen', 'It is for Wednesday'], ['A candle maker', 'It burns under water, which is a niche'], ['Somebody in a trench coat', 'Two of them, in one coat']],
  ice: [['A bar uptown', 'It never melts, so they rinse it and use it again'], ['A figure skater', 'She wants to land that jump, just once'], ['A fish', 'By mail']],
  ember: [['A sauna', 'The members say it is not hot enough. They will not say so twice'], ['A barbecue team', 'State finals'], ['A lighthouse', 'The bulb is discontinued']],
  crystal: [['A radio amateur', 'He has been getting one station, and it knows his name'], ['An optician', 'For somebody who wants to see less'], ['A wedding', 'He asked, and she said: a real one']],
  oddium: [['A piano tuner', 'It hums in tune. Nothing else does'], ['A bank', 'It keeps the vault from being where one would look'], ['No name given', 'The envelope hums as well']],
}
export type Order = { n: number; good: Good; many: number; pays: number; who: string; why: string; done: boolean }
export const dayOf = (now: number) => Math.floor(now / 86_400)
/** The orders that hang on the board today. They are the same in every Bureau, for whoever got equally far. */
export function orders(s: Story, now: number): Order[] {
  const day = dayOf(now)
  const left = ORDERS.filter((o) => !o.after || past(s, o.after))
  return [0, 1, 2].flatMap((n) => {
    if (!left.length) return []
    const roll = dice(day * 31 + n * 7 + 3)
    roll()
    const [o] = left.splice(Math.floor(roll() * left.length), 1)
    const many = Math.max(1, Math.round(o.many * (0.6 + roll())))
    const pays = Math.round(many * GOODS[o.good].worth * (2 + roll()))
    const [who, why] = WHO[o.good][(day + n) % 3]
    return [{ n, good: o.good, many, pays, who, why, done: s.orders.day === day && s.orders.done.includes(n) }]
  })
}
