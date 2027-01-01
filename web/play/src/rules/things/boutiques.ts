/**
 * The seven stores on the Late Mile, on Exo: what they sell, what of it is out today, and what buying it does to one's story. Nothing
 * in here makes anybody stronger than somebody else, and no quest asks for any of it.
 *
 * For whoever builds the street: `openStore(id)` out of `game/work/boutique.ts` opens the counter of one of them over the game, and that
 * is all there is to call. The ids are the keys of STORES: physics, otheryou, warranty, trim, donotfeed, overdue, swap. `STORES[id]` has
 * the name for the sign, and `says` for whoever stands behind the counter. For the window, `showpiece(id)` out of
 * `scene/things/wares.ts` gives a small moving model of each thing: { root, size, tick(seconds), dispose() }, and `stockOf(store, now)`
 * says which of them are out today. A race or anything else with a winner calls `fair(true)` out of `game/hands/perks.ts` when it begins
 * and `fair(false)` when it is over: the gadgets wait outside for that long.
 */
import { count, covers, type Load } from './goods'
import type { Trade } from '../earth/brands'
import { dayOf } from '../story/money'
import { dice } from '../base/rough'
import { owned, shut, spend, type Story } from '../story/story'

export const STORES = {
  physics: { name: 'Slightly Used Physics', line: 'One rule each, bent once, by a careful owner', says: 'Everything works. Not everything works here.' },
  otheryou: { name: 'The Other You', line: 'What the yous next door are wearing', says: 'You looked great in this. Well. One of you did.' },
  warranty: { name: 'Warranty Void', line: 'For ships, and against advice', says: 'You break it, it was like that.' },
  trim: { name: 'Trim', line: 'The edge of a door says a lot about whoever left through it', says: 'The color stays what it is. We only do borders.' },
  donotfeed: { name: 'Do Not Feed', line: 'They have eaten. They will tell you otherwise', says: 'It has picked you. I am so sorry. That will be cash.' },
  overdue: { name: 'Overdue', line: 'Furniture from houses that were never built', says: 'Somebody was going to sit in that. Then they moved the street.' },
  swap: { name: 'The Swap', line: 'No money. Bring something from somewhere', says: 'Put that wallet away. What have you got in your pockets?' },
} as const
export type StoreId = keyof typeof STORES
export const ALL_STORES = Object.keys(STORES) as StoreId[]

/** Where something goes. Of most of them there is one at a time; many: as many as one likes. */
export const SLOTS = {
  gadget: { name: 'Gadgets', many: true },
  steps: { name: 'Footprints', many: false },
  head: { name: 'On your head', many: false },
  back: { name: 'On your back', many: false },
  pet: { name: 'Following you', many: true },
  paint: { name: 'Ship: paint', many: false },
  exhaust: { name: 'Ship: exhaust', many: false },
  horn: { name: 'Ship: horn', many: false },
  extra: { name: 'Ship: extras', many: true },
  edge: { name: 'Doors: edge', many: false },
  drops: { name: 'Doors: what falls out', many: false },
  sound: { name: 'Doors: sound', many: false },
  gun: { name: 'Portal gun', many: false },
  hand: { name: 'In your hand', many: true },
  /** Never on or off: it stands somewhere at home. */
  home: { name: 'For your home', many: true },
} as const
export type Slot = keyof typeof SLOTS
type Boutique = { /** street: not on Exo at all, but in the shops of the earth: see stock.ts. season: for no money anywhere, see season/calendar.ts. */ store: StoreId | 'street' | 'season'; slot: Slot; name: string; say: string; /** How one uses it, once it is theirs. */ use: string; /** In dollars, or else in goods. */ price?: number; cost?: Load; /** Across, deep and high, for what stands at home. */ size?: [number, number, number] }

export const BOUTIQUE = {
  umbrella: { store: 'physics', slot: 'gadget', price: 2400, name: 'An umbrella that falls up', say: 'It was made for rain. Then it changed its mind about down.', use: 'Hold the jump key on your way down, and you take your time. Not with a jetpack on (J)' },
  bounce: { store: 'physics', slot: 'gadget', price: 1700, name: 'A second opinion from the floor', say: 'You land. The floor thinks about it, and disagrees.', use: 'Jump, and you bounce. Run into the landing to stay down' },
  rewind: { store: 'physics', slot: 'gadget', price: 3400, name: 'Three seconds, nearly new', say: 'One owner. He keeps coming back for them.', use: 'Backspace, on foot: takes back your last three seconds of walking' },
  echo: { store: 'physics', slot: 'gadget', price: 2600, name: 'You, four seconds ago', say: 'Does everything you do, and learns nothing from it.', use: 'It walks where you walked. Look behind you' },
  shadow: { store: 'physics', slot: 'gadget', price: 1900, name: 'A shadow with plans', say: 'It did its best for years. Now it would like to dance.', use: 'Stand still for a moment, and look at the ground' },
  orbit: { store: 'physics', slot: 'gadget', price: 1200, name: 'A little gravity of your own', say: 'Three pebbles and a button have moved in with you.', use: 'They go around you. Faster when you do' },
  club: { store: 'physics', slot: 'hand', price: 90, name: 'A golf club, second hand', say: 'Used once, on a moon, by somebody in a hurry.', use: 'It is on your belt. Hold the button to swing back, and let go to hit' },
  bloom: { store: 'physics', slot: 'steps', price: 900, name: 'Steps that take root', say: 'Wherever you were, it is spring now. Gardeners hate this.', use: 'Walk, and look back' },
  backward: { store: 'physics', slot: 'steps', price: 700, name: 'Footprints of somebody leaving', say: 'They go the other way. Nobody has ever met whose they are.', use: 'Walk. Anybody who follows you ends up where you came from' },

  halo: { store: 'otheryou', slot: 'head', price: 1400, name: 'A halo, second hand', say: 'Slightly bent. The last one got it for good behavior, and sold it.', use: 'It hovers over whatever else you wear' },
  teapot: { store: 'otheryou', slot: 'head', price: 1100, name: 'A teapot, worn as a hat', say: 'Where you come from it is the other way around.', use: 'It boils when you run' },
  fishbowl: { store: 'otheryou', slot: 'head', price: 1800, name: 'A bowl with Kevin in it', say: 'Kevin is a fish. Next door he is your manager.', use: 'He swims the way you turn' },
  wings: { store: 'otheryou', slot: 'back', price: 2600, name: 'Paper wings', say: 'They do not work. They have never let that stop them.', use: 'They flap when you are off the ground' },
  cape: { store: 'otheryou', slot: 'back', price: 2100, name: 'A cape with its own wind', say: 'There is no wind here. The cape has heard that before.', use: 'It blows. Always, and from the front' },
  windup: { store: 'otheryou', slot: 'back', price: 900, name: 'The key in your back', say: 'You next door has one as well, and has never asked.', use: 'It turns while you walk. Best not to look what happens when it stops' },
  tail: { store: 'otheryou', slot: 'back', price: 1000, name: 'The tail you nearly had', say: 'It was a close vote.', use: 'It says how you feel, whether you like it or not' },

  night: { store: 'warranty', slot: 'paint', price: 2200, name: 'Paint: a piece of night', say: 'Cut from somewhere near the middle, where it was darkest. The stars came with it.', use: 'It is on your ship already' },
  checkers: { store: 'warranty', slot: 'paint', price: 1500, name: 'Paint: checkers', say: 'It does not go faster. It looks as if it had.', use: 'It is on your ship already' },
  bubbles: { store: 'warranty', slot: 'exhaust', price: 1300, name: 'An exhaust that blows bubbles', say: 'Four thousand horsepower, and a bottle of dish soap.', use: 'Fly, and look at it from outside' },
  confetti: { store: 'warranty', slot: 'exhaust', price: 1100, name: 'An exhaust full of confetti', say: 'Every departure is a party for whoever stays.', use: 'Fly, and look at it from outside' },
  goose: { store: 'warranty', slot: 'horn', price: 800, name: 'A horn with a goose in it', say: 'There is no goose in it. That is what the goose would say.', use: 'Backspace, at the wheel of your ship' },
  underglow: { store: 'warranty', slot: 'extra', price: 1600, name: 'Underglow', say: 'So that the ground knows who is above it.', use: 'It lights up under your ship, once somebody is in it' },
  bell: { store: 'warranty', slot: 'extra', price: 600, name: 'A bell nobody asked for', say: 'It rings when you take off, and when you land. That is all it knows.', use: 'It hangs on the fin of your ship' },
  bobble: { store: 'warranty', slot: 'extra', price: 700, name: 'A very small you, for the dashboard', say: 'It nods. It is the only one on board who agrees with your flying.', use: 'It stands in front of you when you fly' },

  saw: { store: 'trim', slot: 'edge', price: 1300, name: 'Edge: opened with force', say: 'Teeth all around, as on a can that put up a fight.', use: 'On every door you shoot' },
  pixels: { store: 'trim', slot: 'edge', price: 1500, name: 'Edge: too few numbers', say: 'Space, but they ran out of it halfway.', use: 'On every door you shoot' },
  petals: { store: 'trim', slot: 'edge', price: 1700, name: 'Edge: a large flower', say: 'It turns to the light. There is none, so it just turns.', use: 'On every door you shoot' },
  socks: { store: 'trim', slot: 'drops', price: 900, name: 'Lost socks', say: 'So this is where they go. One of each.', use: 'They fall out of every door you shoot' },
  fish: { store: 'trim', slot: 'drops', price: 1100, name: 'A few fish', say: 'They were on their way somewhere. They still are.', use: 'They fall out of every door you shoot, and hop off' },
  doorbell: { store: 'trim', slot: 'sound', price: 800, name: 'Sound: a doorbell', say: 'Politeness, at last. Nobody is ever home.', use: 'Every door you shoot rings' },
  choir: { store: 'trim', slot: 'sound', price: 1200, name: 'Sound: a very small choir', say: 'Four people who know one note each. They are proud of it.', use: 'Every door you shoot is sung open' },
  quack: { store: 'trim', slot: 'sound', price: 600, name: 'Sound: a duck', say: 'It echoes, whatever you have heard.', use: 'Every door you shoot quacks' },

  heron: { store: 'trim', slot: 'gun', price: 2600, name: 'Gun: the heron', say: 'Long, thin and patient. It has never been in a hurry in its life.', use: 'It is in your hand already, with all of your parts on it' },
  haul: { store: 'trim', slot: 'gun', price: 3100, name: 'Gun: two hands', say: 'It needs both of them. One to hold it, and one to explain.', use: 'It is in your hand already, with all of your parts on it' },
  exact: { store: 'trim', slot: 'gun', price: 4200, name: 'Gun: to the millimeter', say: 'It knows exactly where you are. It is a little disappointed.', use: 'It is in your hand already, with all of your parts on it' },

  corner: { store: 'donotfeed', slot: 'pet', price: 3200, name: 'A corner', say: 'Where two walls met once, and got along. The walls are gone. The corner is lonely.', use: 'It follows you, and stands by you wherever you stop' },
  weather: { store: 'donotfeed', slot: 'pet', price: 2800, name: 'A small weather', say: 'Partly cloudy, with a chance of being picked up.', use: 'It drifts after you, and rains when you leave it waiting' },
  pebble: { store: 'donotfeed', slot: 'pet', price: 400, name: 'A rock', say: 'It has never moved. It is just never where you left it.', use: 'Look away' },
  queue: { store: 'donotfeed', slot: 'pet', price: 2200, name: 'A short queue', say: 'Three of them. They do not know what for. They would hate to miss it.', use: 'Stand still, and it forms behind you' },
  hole: { store: 'donotfeed', slot: 'pet', price: 2600, name: 'A hole, house-trained', say: 'It looks up at you. That is more than most holes do.', use: 'It slides after you over the ground. You can not fall in, it is shy' },

  chair: { store: 'overdue', slot: 'home', price: 1800, size: [2.6, 2.6, 4], name: 'The chair that saves your seat', say: 'It has waited eleven years for somebody. It turns to whoever comes in.', use: 'Put it up at home. It turns to you, and comes a little closer when you look away' },
  pane: { store: 'overdue', slot: 'home', price: 3600, size: [5, 0.8, 7.2], name: 'A window with a better view', say: 'The house was never built. The view came anyway.', use: 'Put it up at home. E shows you the next one' },
  early: { store: 'overdue', slot: 'home', price: 1500, size: [2, 1.4, 7.4], name: 'A clock that is early', say: 'It strikes thirteen, and then apologizes.', use: 'Put it up at home. It goes backwards, and E makes it strike' },
  hearth: { store: 'overdue', slot: 'home', price: 2400, size: [5.4, 2, 5], name: 'A fire that is cold', say: 'For summer. The wood grows back.', use: 'Put it up at home. E puts it out, or wakes it' },
  shelf: { store: 'overdue', slot: 'home', price: 1200, size: [4.6, 1.3, 7], name: 'A shelf of books nobody wrote', say: 'All of them are the second part.', use: 'Put it up at home. E takes one out for you' },
  door: { store: 'overdue', slot: 'home', price: 2000, size: [3.8, 1.2, 7.6], name: 'A door to the next room', say: 'There is no next room. It is very sorry about that, every time.', use: 'Put it up at home. E opens it. It is never the same behind it' },

  beanie: { store: 'street', slot: 'head', price: 14, name: 'A woolly hat', say: 'Somebody knitted it, and thought of a larger head.', use: 'It is on your head. It stays there in the rain' },
  strawhat: { store: 'street', slot: 'head', price: 18, name: 'A straw hat', say: 'It says you are on holiday. It says so all year.', use: 'It is on your head, and brings its own shade' },
  shades: { store: 'street', slot: 'head', price: 12, name: 'Dark glasses', say: 'Nobody will know it is you. Everybody will know.', use: 'They are on your nose, at night as well' },
  partyhat: { store: 'street', slot: 'head', price: 5, name: 'A paper hat', say: 'It is somebody’s birthday. It always is.', use: 'It is on your head. The string pinches' },
  helmet: { store: 'street', slot: 'head', price: 25, name: 'A helmet', say: 'For bicycles, stairs and low doors.', use: 'It is on your head. It has not saved anybody yet' },
  headphones: { store: 'street', slot: 'head', price: 45, name: 'Large headphones', say: 'There is nothing on. People leave you alone anyway.', use: 'They are on your ears' },
  backpack: { store: 'street', slot: 'back', price: 35, name: 'A backpack', say: 'It has eleven pockets. What you want is in the twelfth.', use: 'It is on your back. It holds no more than your bag did, but it looks ready' },

  twentyseven: { store: 'season', slot: 'head', name: 'Glasses with the year on them', say: 'They need two zeros to look through. 2027 has one. You make do.', use: 'They are on your nose, and will be wrong in a year' },
  mirrorball: { store: 'season', slot: 'head', name: 'A mirror ball, over your head', say: 'It comes down at midnight. Nobody has told it which one.', use: 'It hangs over you and turns. Once a minute it comes down' },
  googly: { store: 'season', slot: 'head', name: 'Eyes for your eyes', say: 'They see nothing. They have seen everything.', use: 'Move, and they roll' },
  mustache: { store: 'season', slot: 'head', name: 'A mustache, from a box', say: 'Nobody has recognized you since. Nobody did before.', use: 'It sticks. Mostly' },
  antlers: { store: 'season', slot: 'head', name: 'Antlers on a band', say: 'One of them has a bell on it. So has the other, and they disagree.', use: 'They are on your head' },
  snowcap: { store: 'season', slot: 'head', name: 'A small hill of snow', say: 'You stood outside for a moment. It has not melted since.', use: 'It stays on, in July as well' },

  star: { store: 'swap', slot: 'pet', cost: { crystal: 60 }, name: 'A star the size of a plum', say: 'It is warm, it is four billion years old, and it likes you.', use: 'It goes around you. It is in no hurry' },
  blob: { store: 'swap', slot: 'pet', cost: { goo: 60 }, name: 'Some of the goo, back', say: 'You brought sixty. This one asked to stay.', use: 'It hops after you, and is proud of every hop' },
  scarf: { store: 'swap', slot: 'back', cost: { fiber: 80 }, name: 'A scarf that was never finished', say: 'She only wanted to do a few more rows.', use: 'It trails behind you, all nine yards of it' },
  crown: { store: 'swap', slot: 'head', cost: { metal: 70 }, name: 'A crown, of tin', say: 'King of what, it does not say. There was no room on the label.', use: 'It sits a little crooked. They all do' },
  frost: { store: 'swap', slot: 'steps', cost: { ice: 50 }, name: 'Cold feet', say: 'You get them before large decisions, and now also in general.', use: 'Walk, and there is ice where you stepped' },
  lava: { store: 'swap', slot: 'exhaust', cost: { ember: 50 }, name: 'An exhaust that drips', say: 'It is not broken. It was a volcano, and it has retired.', use: 'Fly, and look at it from outside' },
  clause: { store: 'swap', slot: 'gun', cost: { ember: 80 }, name: 'Gun: as per clause nine', say: 'Gilded, horned, and signed for in triplicate. Nobody downstairs remembers by whom.', use: 'It is in your hand already, with all of your parts on it' },
  taffy: { store: 'swap', slot: 'gun', cost: { goo: 90 }, name: 'Gun: from Sugarfall', say: 'Please do not lick it. Somebody did, and one can tell.', use: 'It is in your hand already, with all of your parts on it' },
  eyes: { store: 'swap', slot: 'edge', cost: { oddium: 5 }, name: 'Edge: it looks back', say: 'You have looked into enough holes. It was time.', use: 'On every door you shoot' },
} as const satisfies Record<string, Boutique>
export type Bought = keyof typeof BOUTIQUE
export const ALL_BOUGHT = Object.keys(BOUTIQUE) as Bought[]
export const boutiqueOf = (id: Bought): Boutique => BOUTIQUE[id]
/** What stands at home, and goes the same way as whatever came from the Heap: out of a box, up, and back into it. */
export type Homely = { [K in Bought]: (typeof BOUTIQUE)[K]['slot'] extends 'home' ? K : never }[Bought]
export const isHomely = (id: string): id is Homely => id in BOUTIQUE && BOUTIQUE[id as Bought].slot === 'home'
export const HOMELY = ALL_BOUGHT.filter(isHomely)

/** How many things each store has out on one day, and how late somebody who stood at the counter at midnight can still pay. */
export const OUT = 4
export const GRACE = 600
/** What a store has out on a day: the same for everybody. The first one is the thing of the day, for a fifth less. */
export function stockOn(store: StoreId, day: number): Bought[] {
  const roll = dice(day * 31 + ALL_STORES.indexOf(store) * 7 + 11)
  roll()
  return ALL_BOUGHT.filter((id) => BOUTIQUE[id].store === store).map((id) => ({ id, by: roll() })).sort((a, b) => a.by - b.by).slice(0, OUT).map((o) => o.id)
}
/** Whether something comes from the shops of the earth, and is never out in a store on Exo. */
export const isStreet = (id: Bought) => BOUTIQUE[id].store === 'street'
/** Whether it is only ever found, in its season. */
export const isSeasonal = (id: Bought) => BOUTIQUE[id].store === 'season'
const elsewhere = (store: StoreId | 'street' | 'season'): store is 'street' | 'season' => store === 'street' || store === 'season'
export const stockOf = (store: StoreId, now: number) => stockOn(store, dayOf(now))
/** What one thing costs on a day, in dollars; 0 for whatever is swapped. */
export function askedOn(id: Bought, day: number): number {
  const { price = 0, store } = boutiqueOf(id)
  return !elsewhere(store) && stockOn(store, day)[0] === id ? price - Math.floor(price / 5) : price
}
/** In how many days it is out again, from tomorrow on. */
export function backIn(id: Bought, now: number): number {
  const { store } = BOUTIQUE[id]
  if (!elsewhere(store)) for (let n = 1; n < 60; n++) if (stockOn(store, dayOf(now) + n).includes(id)) return n
  return 60
}
/** Why one can't have it now, or nothing. */
export function noSale(s: Story, id: Bought, now: number): '' | 'yours' | 'gone' | 'cash' | 'goods' | 'shut' {
  const { store, cost } = boutiqueOf(id)
  if (shut(s)) return 'shut'
  if (s.bought.includes(id)) return 'yours'
  // whoever stood there when the day was over gets what they were looking at, for what it said
  const day = elsewhere(store) ? undefined : [now, now - GRACE].map(dayOf).find((d) => stockOn(store, d).includes(id))
  if (day === undefined) return 'gone'
  if (cost) return covers(owned(s), cost) ? '' : 'goods'
  return s.cash >= askedOn(id, day) ? '' : 'cash'
}
/** Puts it on, and takes off whatever was there; or takes it off. */
export function wear(s: Story, id: Bought, on: boolean): Story | null {
  const { slot } = BOUTIQUE[id]
  if (slot === 'home' || !s.bought.includes(id) || s.on.includes(id) === on) return null
  const rest = s.on.filter((o) => o !== id && (SLOTS[slot].many || BOUTIQUE[o].slot !== slot))
  return { ...s, on: on ? [...rest, id] : rest }
}
/** Over the counter. What one has just bought is on at once, or in a box at home. */
export function get(s: Story, id: Bought, now: number): Story | null {
  if (noSale(s, id, now)) return null
  const { cost, store } = boutiqueOf(id)
  if (elsewhere(store)) return null
  const day = [now, now - GRACE].map(dayOf).find((d) => stockOn(store, d).includes(id))!
  const paid = cost ? spend(s, cost) : { ...s, cash: s.cash - askedOn(id, day) }
  const next = { ...paid, bought: [...s.bought, id] }
  return isHomely(id) ? { ...next, things: { ...s.things, [id]: (s.things[id] ?? 0) + 1 } } : wear(next, id, true)
}
/** What an ordinary shop on the earth has as well, at any time, and for how much. */
export const GEAR_HERE = { club: { name: 'a golf club', price: 140, trades: ['sports'] } } as const satisfies Partial<Record<Bought, { name: string; price: number; trades: Trade[] }>>
export type Gear = keyof typeof GEAR_HERE
export const ALL_GEAR = Object.keys(GEAR_HERE) as Gear[]
export const gearAt = (trade: Trade) => ALL_GEAR.filter((id) => (GEAR_HERE[id].trades as readonly Trade[]).includes(trade))
/** Over the counter of one of those. */
export function gear(s: Story, id: Gear): Story | null {
  const { price } = GEAR_HERE[id]
  if (shut(s) || s.bought.includes(id) || s.cash < price) return null
  return wear({ ...s, cash: s.cash - price, bought: [...s.bought, id] }, id, true)
}
/** With one of everything, for whoever plays god. */
export const withAll = (s: Story): Story => ({ ...s, bought: [...ALL_BOUGHT], things: { ...s.things, ...Object.fromEntries(HOMELY.map((id) => [id, 1])) } })
/** How much of something they want one has. */
export const hasOf = (s: Story, cost: Load) => { const have = owned(s); return Object.entries(cost).reduce((n, [g, m]) => n + Math.min(m, have[g as keyof Load] ?? 0), 0) / count(cost) }
