/**
 * The Heap: a shop on the computer that sells what nobody needs. What one orders comes to the front door a little later, and can then be
 * put up anywhere at home. Some of it costs more than anybody has, and that is on purpose: it is there to be wanted.
 */
import { ITEMS, type ItemId, shopping } from '../story/money'
import type { Homely } from './boutiques'
import type { Story } from '../story/story'

export type Aisle = 'Home' | 'Garden' | 'Finer things' | 'Not yet'
/** size: how wide, deep and high it is. say: what the page says about it. does: what E does with it once it stands there, if anything. */
type Shown = { name: string; price: number; aisle: Aisle; size: [w: number, d: number, h: number]; say: string; does?: string; /** Not for sale: it comes out of the story, and goes up at home like the rest. */ given?: true }
export const SHELF = {
  duck: { name: 'Rubber duck', price: 9, aisle: 'Home', size: [0.7, 0.8, 0.7], say: 'Listens to all your problems. Solves some of them.', does: 'squeeze it' },
  clock: { name: 'Stopped clock', price: 12, aisle: 'Home', size: [1.2, 0.5, 1.4], say: 'Right twice a day, which beats most apps.', does: 'read it' },
  cactus: { name: 'Plastic cactus', price: 14, aisle: 'Home', size: [0.8, 0.8, 1.7], say: 'Needs no water. Somebody will water it.' },
  fish: { name: 'Singing fish', price: 35, aisle: 'Home', size: [1.9, 0.7, 1.6], say: 'Knows one song. So will you.', does: 'ask for the song' },
  lamp: { name: 'Lava lamp', price: 45, aisle: 'Home', size: [0.7, 0.7, 1.8], say: 'Not real lava. We asked for real lava.' },
  rug: { name: 'Round rug', price: 60, aisle: 'Home', size: [6, 6, 0.08], say: 'Holds a room together. The room was fine before.' },
  globe: { name: 'Globe with a mistake', price: 70, aisle: 'Home', size: [1.6, 1.6, 2.6], say: 'One country too many. The people there are very nice.', does: 'spin it' },
  button: { name: 'Big red button', price: 99, aisle: 'Home', size: [1.6, 1.6, 2.9], say: 'Does nothing. Guaranteed, or your money back.', does: 'press it' },
  flamingo: { name: 'Lawn flamingo', price: 18, aisle: 'Garden', size: [1, 1.6, 3.2], say: 'Sold one at a time. They do not stay that way.' },
  gnome: { name: 'Garden gnome', price: 25, aisle: 'Garden', size: [1, 1, 2.1], say: 'Keeps watch. He will not say over what.' },
  rock: { name: 'Certified moon rock', price: 40, aisle: 'Garden', size: [2.2, 1.8, 1.4], say: 'From the gravel pit by the airport. The certificate is real.' },
  gum: { name: 'Gumball machine', price: 160, aisle: 'Garden', size: [1.3, 1.3, 3.9], say: 'Takes quarters. Nobody has had a quarter since 2019.', does: 'shake it' },
  wavy: { name: 'Wavy man', price: 250, aisle: 'Garden', size: [2.4, 2.4, 13], say: 'He is happy for you. He cannot help it.' },
  armor: { name: 'Suit of armor', price: 900, aisle: 'Finer things', size: [2.2, 1.6, 6.4], say: 'There is nobody in it. We looked twice.', does: 'knock on it' },
  disco: { name: 'Disco ball on a stick', price: 1200, aisle: 'Finer things', size: [2, 2, 7], say: 'For people whose landlord said no holes.' },
  bones: { name: 'Dinosaur, some assembly', price: 24_000, aisle: 'Finer things', size: [15, 4, 8], say: '340 bones. There is always one left over.' },
  throne: { name: 'Throne, used', price: 48_000, aisle: 'Finer things', size: [3.4, 3.2, 7.4], say: 'One careful owner, until the end.' },
  volcano: { name: 'Pocket volcano', price: 75_000, aisle: 'Finer things', size: [4, 4, 3], say: 'For large pockets. Dormant on Sundays, mostly.', does: 'poke it' },
  vase: { name: 'Flowers in a vase', price: 22, aisle: 'Home', size: [1, 1, 2.2], say: 'They do not wilt. Best not to ask them why.' },
  fern: { name: 'A fern that listens', price: 16, aisle: 'Home', size: [1.8, 1.8, 2.4], say: 'Talk to it. It has never told anybody.' },
  candle: { name: 'A candle', price: 8, aisle: 'Home', size: [0.6, 0.6, 1.1], say: 'It smells of a room with a candle in it.', does: 'blow it out' },
  snowglobe: { name: 'Snow globe', price: 12, aisle: 'Home', size: [0.8, 0.8, 1.1], say: 'It has been winter in there since it was made.', does: 'shake it' },
  butler: { name: 'Clockwork butler', price: 250_000, aisle: 'Not yet', size: [2, 1.8, 6.2], say: 'He bows. The rest is in the next version.', does: 'nod to him' },
  machine: { name: 'Time machine, one way', price: 500_000, aisle: 'Not yet', size: [4, 4, 7.6], say: 'Takes you to the future at one second per second.', does: 'switch it on' },
  pineapple: { name: 'The Grand Pineapple of Bertram', price: 1_250_000, aisle: 'Not yet', size: [1.6, 1.6, 4], say: 'Do not pull the leaf. If you have pulled the leaf, you know who you are.', does: 'pull the leaf' },
  gem: { name: 'Diamond the size of a cat', price: 4_000_000, aisle: 'Not yet', size: [1.8, 1.8, 3.9], say: 'Cat for comparison not included.' },
  moon: { name: 'Deed to the back of the moon', price: 9_999_999, aisle: 'Not yet', size: [2.4, 1.6, 4.8], say: 'Nobody who lives there has complained so far.', does: 'read the small print' },
  coal: { name: 'An ember that does not go out', price: 0, given: true, aisle: 'Finer things', size: [1.4, 1.4, 2.4], say: 'It was the very first complaint. Somebody was cold.' },
  scab: { name: 'A scab, off a door', price: 0, given: true, aisle: 'Finer things', size: [1.4, 1.2, 1.5], say: 'Red and green, and neither is winning.' },
  closed: { name: 'A complaint, closed', price: 0, given: true, aisle: 'Finer things', size: [2, 0.9, 2.6], say: 'Framed. There is one of these.' },
} satisfies Record<string, Shown>
export type Trinket = keyof typeof SHELF
export const TRINKETS = Object.keys(SHELF) as Trinket[]
export const thingOf = (id: Trinket): Shown => SHELF[id]
export const AISLES = [...new Set(TRINKETS.map((t) => SHELF[t].aisle))] as Aisle[]

/** Something on its way, or at the door already: what it is, and when it gets there, in seconds. */
export type Parcel = { what: Trinket | ItemId; due: number }
/** Something that stands at home, on the plan of the house, and degrees clockwise. */
export type Decor = { what: Trinket | Homely; x: number; y: number; z: number; turn: number }
/** How long Gus takes, how much he has on the van for one door, and how much one can own and put up. */
export const POST = { takes: 40, parcels: 8, owned: 200, up: 80 } as const

const isItem = (what: string): what is ItemId => what in ITEMS
export const priceOf = (what: Trinket | ItemId) => (isItem(what) ? ITEMS[what].price + ITEMS[what].post : SHELF[what].price)
export const callOf = (what: Trinket | ItemId) => (isItem(what) ? ITEMS[what].name : SHELF[what].name)
export const atDoor = (s: Story, now: number) => s.parcels.filter((p) => p.due <= now)
/** What is on its way: how many, and how many seconds until the next one is there. late: how many Gus still has that ought to be there. */
export function coming(s: Story, now: number, late = 0): { many: number; left: number } | null {
  const all = s.parcels.filter((p) => p.due > now)
  return all.length || late ? { many: all.length + late, left: late ? 0 : Math.min(...all.map((p) => p.due)) - now } : null
}
/** The same in words, and no more exact than anybody could be who walks. */
export const tellComing = ({ many, left }: { many: number; left: number }) => `${many} ${many > 1 ? 'parcels' : 'parcel'}, ${left > 5 ? `about ${Math.ceil(left / 10) * 10} s` : 'any moment'}`
const many = (s: Story) => s.decor.length + s.parcels.length + Object.values(s.things).reduce((n, m) => n + m, 0)

/** Orders something. What a quest needs is only there while it needs it, and once. */
export function mail(s: Story, what: Trinket | ItemId, now: number): Story | null {
  if ((!isItem(what) && 'given' in SHELF[what]) || s.cash < priceOf(what) || s.parcels.length >= POST.parcels || many(s) >= POST.owned) return null
  if (isItem(what) && (shopping(s) !== what || s.parcels.some((p) => p.what === what))) return null
  return { ...s, cash: s.cash - priceOf(what), parcels: [...s.parcels, { what, due: now + POST.takes }] }
}
/** Opens the first parcel at the door. */
export function unpack(s: Story, now: number): { story: Story; what: Trinket | ItemId } | null {
  const n = s.parcels.findIndex((p) => p.due <= now)
  if (n < 0) return null
  const { what } = s.parcels[n]
  const parcels = s.parcels.filter((_, i) => i !== n)
  return { what, story: { ...s, parcels, ...(!isItem(what) && { things: { ...s.things, [what]: (s.things[what] ?? 0) + 1 } }) } }
}
/** Puts up something one has in a box, and packs it again. */
export function putUp(s: Story, d: Decor): Story | null {
  const have = s.things[d.what] ?? 0
  if (have < 1 || s.decor.length >= POST.up) return null
  const { [d.what]: _, ...rest } = s.things
  return { ...s, things: have > 1 ? { ...rest, [d.what]: have - 1 } : rest, decor: [...s.decor, d] }
}
export function takeDown(s: Story, n: number): Story | null {
  const d = s.decor[n]
  return d ? { ...s, decor: s.decor.filter((_, i) => i !== n), things: { ...s.things, [d.what]: (s.things[d.what] ?? 0) + 1 } } : null
}
