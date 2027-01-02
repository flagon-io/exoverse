/**
 * What the shops on the earth sell, all of it in this one place: each thing, what one does with it, and which trade has it out. What a
 * shop has today follows from its number and the day, so it is the same for everybody. Every thing does something, however small, and
 * nothing in here makes anybody better at anything. A thing without a use is not for sale. The server has the same rules in stock.go.
 *
 * To add a thing: a line in ARTICLES, its id in STOCK, and how it looks in LOOKS (scene/things/articles.ts). Then `make content`.
 */
import { BOUTIQUE, type Bought, GRACE, wear } from './boutiques'
import type { Trade } from '../earth/brands'
import { dayOf } from '../story/money'
import { dice } from '../base/rough'
import { POST, SHELF, type Trinket } from './shop'
import type { Story } from '../story/story'

/** What comes of using something out of the bag. */
export type Use = 'eat' | 'drink' | 'give' | 'pet' | 'map' | 'sober' | 'read' | 'bubbles' | 'confetti' | 'noise' | 'glow'
/** How whoever sells it goes about it. From the shelf, if it doesn't say. */
export type Make = 'shelf' | 'brew' | 'pour' | 'grill' | 'wrap' | 'scoop'
/**
 * now: eaten or drunk where one stands. bag: carried, and used later. home: in a box, to be put up at home. wear: on at once, and one of
 * each for good. keeps: using it doesn't use it up.
 */
type Shown = { name: string; price: number; /** What it does, in one line. */ say: string; make?: Make; /** What there is to say once it is gone, or used. */ after?: readonly string[] }
export type Article = Shown & ({ kind: 'now'; use: 'eat' | 'drink' } | { kind: 'bag'; use: Use; keeps?: true } | { kind: 'home'; is: Trinket } | { kind: 'wear'; is: Bought })

const eat = (name: string, price: number, say: string, make: Make, ...after: string[]) => ({ kind: 'now', use: 'eat', name, price, say, make, after }) as const
const drink = (name: string, price: number, say: string, make: Make, ...after: string[]) => ({ kind: 'now', use: 'drink', name, price, say, make, after }) as const
const bag = (use: Use, name: string, price: number, say: string, ...after: string[]) => ({ kind: 'bag', use, name, price, say, after }) as const
const keep = (use: Use, name: string, price: number, say: string, ...after: string[]) => ({ kind: 'bag', keeps: true, use, name, price, say, after }) as const
const home = (is: Trinket) => ({ kind: 'home', is, name: SHELF[is].name, price: SHELF[is].price, say: `For your home. ${SHELF[is].say}` }) as const
const worn = (is: Bought, price: number = BOUTIQUE[is as 'halo'].price) => ({ kind: 'wear', is, name: BOUTIQUE[is].name, price, say: BOUTIQUE[is].say }) as const

export const ARTICLES = {
  // ---------- hot, and gone in a minute ----------
  coffee: drink('A coffee', 5, 'Drink it here. Your name goes on the cup, more or less', 'brew', 'Your name is on the cup. It is not your name', 'Hot, brown, and gone'),
  espresso: drink('A very small coffee', 4, 'Drink it here. It takes one sip and all of your attention', 'brew', 'It was one sip. You can hear colors', 'Gone before the cup knew about it'),
  latte: drink('Mostly milk', 6, 'Drink it here. There is a leaf drawn on it, or a fern', 'brew', 'You drank the leaf first. Everybody does', 'There was coffee in there. You are nearly sure'),
  cocoa: drink('Cocoa', 5, 'Drink it here. Nobody is too old for it', 'brew', 'You have a moustache now', 'It is six in the evening, and it snows, somewhere'),
  iced: drink('Coffee, but cold', 6, 'Drink it here. On purpose, they say', 'pour', 'Mostly ice. The ice was very good', 'Cold, brown, and gone'),
  tea: drink('A cup of tea', 4, 'Drink it here. It wants four minutes', 'brew', 'It says to wait four minutes. You wait three. It knows', 'Leaves, water, patience'),
  mint: drink('Mint tea', 4, 'Drink it here. There is half a garden in it', 'brew', 'You breathe in, and it goes all the way down', 'A leaf stays on your tooth until Thursday'),
  soda: drink('Something fizzy', 3, 'Drink it here. It comes with more ice than cup', 'pour', 'It goes up your nose. That is how you know', 'Sweet, loud, and over'),
  lemonade: drink('Lemonade', 4, 'Drink it here. Somebody was cross with a lemon', 'pour', 'Your face makes a face', 'It was sour, and then it said sorry'),
  shake: drink('A milkshake', 6, 'Drink it here. The straw will not help', 'pour', 'You won against the straw', 'Your head hurts for nine seconds. Worth it'),
  // ---------- on a plate, or in paper ----------
  burger: eat('A burger', 8, 'Eat it here. It is as tall as it is wide', 'grill', 'It fell apart at the end. So did you, a little', 'The pickle was the best part. It knew'),
  tower: eat('A burger with a problem', 13, 'Eat it here. It needs both hands and a plan', 'grill', 'You had no plan. There is sauce on your elbow', 'Four floors, no lift'),
  fries: eat('Fries', 4, 'Eat them here. The long ones first', 'grill', 'The last one was the short one. It always is', 'There were two more at the bottom of the bag'),
  slice: eat('A slice of pizza', 5, 'Eat it here. Fold it, or be told to', 'grill', 'It burned the roof of your mouth. You knew it would', 'You folded it. Somebody nodded'),
  pizza: eat('A whole pizza', 14, 'Eat it here. Eight slices, one of you', 'grill', 'You said you would stop at five', 'All of it. Nobody will ask'),
  tacos: eat('Three tacos', 7, 'Eat them here. Lean forward', 'grill', 'Most of it went in', 'There is a fourth one now, made of what fell out'),
  burrito: eat('A burrito', 9, 'Eat it here. It weighs what a cat weighs', 'wrap', 'The last bite was all rice. You have made peace with it', 'You need to sit down, and there is no chair for this'),
  noodles: eat('Noodles', 10, 'Eat them here. Loud is polite', 'grill', 'You were very polite', 'One of them is still going'),
  dumplings: eat('Six dumplings', 8, 'Eat them here. One of them is too hot', 'grill', 'It was the third one', 'Six went in. You counted five'),
  sushi: eat('Something round and raw', 13, 'Eat it here. The green bit is not for show', 'wrap', 'The green bit was not for show', 'It was a small sea, with rice'),
  curry: eat('Curry', 11, 'Eat it here. They asked how hot, and you were brave', 'grill', 'You can feel your ears', 'Next time you will say: medium'),
  steak: eat('A steak', 24, 'Eat it here. It comes with a serious knife', 'grill', 'You sawed, and it was worth it', 'Neither of you said a word'),
  battered: eat('Fish in a coat', 12, 'Eat it here. Under the coat it is mostly fish', 'grill', 'It was very well dressed', 'Salt, vinegar, and a gull that knows where you live'),
  wingsy: eat('Some of the bird', 9, 'Eat it here. They will not say which', 'grill', 'You still do not know which', 'There is a napkin. There are not enough napkins'),
  kebab: eat('Something off the spit', 8, 'Eat it here. It has been turning since Tuesday', 'wrap', 'All sauces. You said all sauces', 'It got everywhere, and you regret nothing'),
  sandwich: eat('A sandwich', 7, 'Eat it here. Two breads, and something in between', 'wrap', 'They cut it from corner to corner. That makes it better', 'The middle bit was the good bit'),
  pasta: eat('Pasta', 12, 'Eat it here. Somebody’s grandmother is watching', 'grill', 'She nodded. That is as far as she goes', 'You cleaned the plate with bread. Correct'),
  omelet: eat('An omelet', 10, 'Eat it here. It is three eggs that trusted somebody', 'grill', 'Fluffy, yellow, French about it', 'You could make that at home. You could not'),
  special: eat('Whatever is hot', 9, 'Eat it here. It is hot, and it is food', 'grill', 'It was hot, and it was food. They keep their word', 'You ask what was in it. They say yes'),
  soup: eat('Soup of some day', 6, 'Eat it here. They do not say which day', 'pour', 'Tuesday, you think', 'It was soup. It did not try to be anything else'),
  popcorn: eat('Popcorn', 7, 'Eat it here. It will not last until the film', 'scoop', 'Gone. The film has not started', 'You will find some of it in your sleeve'),
  // ---------- cold, sweet, or both ----------
  scoop: eat('One scoop', 4, 'Eat it here. Quickly', 'scoop', 'Ow. Worth it. Ow', 'It ran down your wrist, and you let it'),
  scoops: eat('Three scoops', 7, 'Eat it here. It leans', 'scoop', 'It leaned, and you were faster', 'You have lost track of which was which'),
  donut: eat('A ring with sprinkles', 3, 'Eat it here. The hole is free', 'wrap', 'The hole was very light', 'Pink fingers. No witnesses'),
  croissant: eat('Something with butter', 3, 'Eat it here. Mind the crumbs', 'wrap', 'It is mostly butter. So are you, for a minute', 'Crumbs. You will find them in March'),
  roll: eat('A cinnamon roll', 4, 'Eat it here. From the outside in', 'wrap', 'The middle was the reason for all of it', 'You are stuck to the paper, and at peace'),
  tart: eat('A small tart', 5, 'Eat it here. It is too pretty, and that will not save it', 'wrap', 'It was too pretty. Was', 'One strawberry got away'),
  // ---------- to take along ----------
  apple: bag('eat', 'An apple', 2, 'Goes in your bag. Eat it whenever', 'Crunchy. It has a sticker with a number, and you feel watched', 'An apple a day. You are eleven years behind'),
  pear: bag('eat', 'A pear', 1, 'Goes in your bag. Ripe for eleven minutes', 'You were just in time', 'It tastes like a pear. That is rarer than you would think'),
  banana: bag('eat', 'A banana', 1, 'Goes in your bag. It comes in its own bag already', 'No label, no lid, no questions', 'You look for a bin, for quite a while'),
  chips: bag('eat', 'A bag of air', 3, 'Goes in your bag. There are chips in it as well', 'It is mostly air. Good air, though', 'The wrapper says NEW TASTE. It does not say of what'),
  bar: bag('eat', 'A chocolate bar', 2, 'Goes in your bag. It will not be there long', 'Gone before you had it open', 'You broke off one piece. Then all the others'),
  candy: bag('eat', 'A bag of something', 3, 'Goes in your bag. The red ones are the good ones', 'All of them are red', 'Your teeth would like a word'),
  nuts: bag('eat', 'Peanuts', 3, 'Go in your bag. May contain nuts', 'They did contain nuts', 'The last one is always the bad one'),
  jerky: bag('eat', 'A strip of something', 6, 'Goes in your bag. It keeps for years, and tastes like it', 'You chew. The sun goes down', 'It has fought back, and lost'),
  loaf: bag('eat', 'A loaf of bread', 4, 'Goes in your bag. Still warm', 'You wanted one bite. There is no loaf now', 'It was warm all the way through'),
  cheese: bag('eat', 'A wedge of cheese', 6, 'Goes in your bag, and everybody will know', 'It bit back', 'People stood a little further off'),
  can: bag('drink', 'A can of fizz', 2, 'Goes in your bag. Do not run', 'You ran. It is on your shirt', 'Pssht, and then quiet'),
  water: bag('drink', 'A bottle of water', 2, 'Goes in your bag. It is what it says', 'Water. It has never let you down', 'You feel like somebody who drinks enough water'),
  juice: bag('drink', 'Juice, with bits', 4, 'Goes in your bag. The bits are the fruit', 'You chewed your drink', 'Orange, all the way down'),
  posies: bag('give', 'Some flowers', 6, 'Go in your bag. Give them to whoever stands behind a counter', 'They did not see that coming'),
  roses: bag('give', 'A dozen roses, less one', 14, 'Go in your bag. Give them to whoever stands behind a counter', 'Eleven roses. Somebody will have a very good day'),
  bottle: bag('give', 'A bottle with a ribbon', 16, 'Goes in your bag. It is not for you. Give it to somebody behind a counter', 'They say you should not have. You did'),
  biscuit: bag('pet', 'A biscuit for a dog', 3, 'Goes in your bag. For a dog of yours, close by', 'He is your best friend. He was already, but now he has said so'),
  fishy: bag('pet', 'A small dried fish', 3, 'Goes in your bag. For a cat of yours, close by', 'She takes it, and leaves. That was a thank you'),
  streets: bag('map', 'A map, on paper', 4, 'Goes in your bag. Unfold it, and it marks the closest sight worth a trip', 'You will never fold it back the way it was'),
  tablets: bag('sober', 'Tablets that fizz', 5, 'Go in your bag. For when the room leans', 'The floor is where it was'),
  bubbles: bag('bubbles', 'Soap bubbles', 4, 'Go in your bag. Blow, and look up', 'Every one of them made it further than you thought'),
  popper: bag('confetti', 'A popper', 3, 'Goes in your bag. Pull the string, and it is a party', 'It was a party. It lasted three seconds'),
  glowstick: bag('glow', 'A stick that glows', 3, 'Goes in your bag. Crack it, and it lights the spot where you stand, for a few minutes', 'It is green, and it is proud of it'),
  tooter: keep('noise', 'A tin horn', 6, 'Goes in your bag, and stays there. It knows one note, and the note is a goose', 'Honk. Somewhere, a real one looks up', 'Honk. It was never going to be anything else'),
  ringer: keep('noise', 'A bell for a bicycle', 9, 'Goes in your bag, and stays there. It rings. You do not need a bicycle', 'Ring. Two people step aside for nobody', 'Ring. You feel faster, and are not'),
  tone: keep('noise', 'A ringtone', 4, 'Goes in your bag, and stays there. A doorbell, wherever you are', 'Ding dong. Three people check their pockets', 'Ding dong. Nobody is at the door, as there is no door'),
  quacker: keep('noise', 'A duck, for calling ducks', 7, 'Goes in your bag, and stays there. It quacks. No duck has ever come', 'Quack. Nothing. They know', 'Quack. A long silence, from ducks'),
  novel: keep('read', 'A paperback', 8, 'Goes in your bag, and stays there. A page at a time', 'Chapter one. It rained, and so did he.', '“You are late,” she said. He was not even the one she was waiting for.', 'The butler did not do it. He had not done anything since 1974.', 'Here somebody has pressed a leaf. It is the best part so far.', 'The last page is missing. The one before it seems happy.'),
  comic: keep('read', 'A comic book', 5, 'Goes in your bag, and stays there. A page at a time', 'KRAK! It was only the shelf.', 'Captain Reasonable asks the villain to use his indoor voice.', 'Two pages of running. They are very good legs.', 'TO BE CONTINUED. It was not.'),
  daily: keep('read', 'Yesterday’s paper', 1, 'Goes in your bag, and stays there. A page at a time', 'Nothing has happened. It takes them sixteen pages to say so.', 'LOCAL MAN FINDS KEYS. He was sitting on them.', 'The weather: it was.', 'The crossword is done already, and wrong.'),
  glossy: keep('read', 'A magazine about sofas', 4, 'Goes in your bag, and stays there. A page at a time', 'Nine sofas you can not sit on.', 'Beige is back. Nobody had seen it leave.', 'A quiz: which cushion are you? You are the one on the floor.'),
  postcard: keep('read', 'A postcard, already written', 1, 'Goes in your bag, and stays there. It is not to you', 'The food is fine. Gerald is not speaking to the pool.', 'There is no name on it. The stamp is very pretty.'),
  // ---------- for the house ----------
  duck: home('duck'), clock: home('clock'), cactus: home('cactus'), fish: home('fish'), lamp: home('lamp'), rug: home('rug'), globe: home('globe'), flamingo: home('flamingo'), gnome: home('gnome'), rock: home('rock'), gum: home('gum'), wavy: home('wavy'), armor: home('armor'), disco: home('disco'), vase: home('vase'), fern: home('fern'), candle: home('candle'), snowglobe: home('snowglobe'),
  // ---------- to wear ----------
  beanie: worn('beanie'), strawhat: worn('strawhat'), shades: worn('shades'), partyhat: worn('partyhat'), helmet: worn('helmet'), headphones: worn('headphones'), backpack: worn('backpack'),
  /** The one from Exo, for more money: see GEAR_HERE. */
  club: worn('club', 140),
} as const satisfies Record<string, Article>
export type ArticleId = keyof typeof ARTICLES
export const ALL_ARTICLES = Object.keys(ARTICLES) as ArticleId[]
export const articleOf = (id: ArticleId): Article => ARTICLES[id]

/** What each trade has: the first ones on any day, and the others when it is their turn. A trade that isn't here sells nothing one could carry out. */
export const STOCK: Partial<Record<Trade, [always: ArticleId[], some: ArticleId[]]>> = {
  groceries: [['apple', 'loaf', 'water', 'chips'], ['banana', 'pear', 'cheese', 'juice', 'bar', 'nuts', 'candle', 'posies', 'can', 'biscuit', 'fishy', 'roses', 'bottle', 'vase', 'fern', 'dumplings']],
  corner: [['bar', 'chips', 'can'], ['water', 'banana', 'nuts', 'candy', 'daily', 'comic', 'glowstick', 'biscuit', 'tablets', 'juice', 'postcard', 'popper', 'partyhat', 'gum']],
  fuel: [['chips', 'can', 'streets'], ['coffee', 'jerky', 'nuts', 'bar', 'water', 'shades', 'glowstick', 'tooter', 'daily', 'postcard', 'snowglobe', 'beanie', 'strawhat', 'tone']],
  greens: [['apple', 'pear', 'banana'], ['juice', 'nuts', 'fern', 'cactus', 'posies']],
  butcher: [['jerky', 'sandwich', 'biscuit'], ['cheese', 'wingsy', 'fishy', 'soup']],
  coffee: [['coffee', 'espresso', 'latte'], ['cocoa', 'iced', 'tea', 'croissant', 'roll', 'novel']],
  tea: [['tea', 'mint'], ['cocoa', 'tart', 'croissant', 'candle', 'novel', 'iced']],
  bakery: [['croissant', 'loaf', 'roll'], ['tart', 'coffee', 'sandwich', 'cocoa', 'donut']],
  donuts: [['donut', 'coffee'], ['roll', 'cocoa', 'shake', 'iced', 'candy']],
  ice: [['scoop', 'scoops'], ['shake', 'lemonade', 'coffee', 'water', 'candy']],
  sweets: [['candy', 'bar'], ['tart', 'cocoa', 'gum', 'popper', 'scoop', 'nuts']],
  burgers: [['burger', 'fries', 'soda'], ['tower', 'shake', 'wingsy', 'lemonade', 'scoop']],
  pizza: [['slice', 'pizza', 'soda'], ['lemonade', 'soup', 'scoop', 'pasta']],
  tacos: [['tacos', 'burrito', 'soda'], ['lemonade', 'fries', 'soup', 'chips']],
  noodles: [['noodles', 'dumplings', 'tea'], ['soup', 'soda', 'curry', 'mint']],
  food: [['special', 'soup', 'soda'], ['burger', 'fries', 'omelet', 'coffee', 'tart', 'sandwich']],
  trattoria: [['pasta', 'pizza', 'espresso'], ['soup', 'tart', 'lemonade', 'loaf']],
  bistro: [['omelet', 'soup', 'espresso'], ['steak', 'tart', 'fries', 'lemonade']],
  sushi: [['sushi', 'dumplings', 'tea'], ['noodles', 'soup', 'soda']],
  curry: [['curry', 'tea', 'soda'], ['soup', 'dumplings', 'mint', 'scoop']],
  steak: [['steak', 'fries', 'soda'], ['burger', 'soup', 'tart', 'lemonade']],
  seafood: [['battered', 'fries', 'lemonade'], ['soup', 'sushi', 'soda', 'fishy']],
  chicken: [['wingsy', 'fries', 'soda'], ['burger', 'lemonade', 'shake', 'soup']],
  kebab: [['kebab', 'fries', 'soda'], ['mint', 'lemonade', 'soup', 'tart']],
  sandwiches: [['sandwich', 'chips', 'soda'], ['soup', 'coffee', 'apple', 'lemonade', 'roll']],
  pharmacy: [['tablets', 'water'], ['candy', 'shades', 'bubbles', 'candle', 'juice', 'glossy', 'glowstick', 'headphones']],
  hardware: [['glowstick', 'lamp', 'gnome'], ['flamingo', 'wavy', 'clock', 'cactus', 'helmet', 'candle', 'jerky', 'rock', 'rug', 'disco', 'globe', 'ringer', 'backpack']],
  clothes: [['beanie', 'shades', 'backpack'], ['strawhat', 'partyhat', 'rug', 'candle']],
  shoes: [['shades', 'backpack'], ['beanie', 'strawhat', 'rug', 'glossy']],
  sports: [['club', 'water', 'helmet'], ['backpack', 'beanie', 'shades', 'bar', 'tooter', 'nuts']],
  bikes: [['helmet', 'ringer'], ['backpack', 'water', 'shades', 'bar', 'streets']],
  books: [['novel', 'comic', 'glossy'], ['postcard', 'globe', 'candle', 'tea', 'streets', 'daily']],
  kiosk: [['daily', 'glossy', 'comic'], ['postcard', 'bar', 'streets', 'candy', 'can', 'novel']],
  toys: [['duck', 'bubbles', 'comic'], ['popper', 'globe', 'quacker', 'tooter', 'partyhat', 'gum', 'snowglobe']],
  florist: [['posies', 'roses', 'vase'], ['fern', 'cactus', 'candle', 'flamingo']],
  pets: [['biscuit', 'fishy'], ['quacker', 'fish', 'rock', 'water', 'duck']],
  phones: [['tone', 'headphones'], ['glowstick', 'lamp', 'disco', 'can', 'globe']],
  stuff: [['candle', 'postcard'], ['duck', 'cactus', 'lamp', 'vase', 'rug', 'snowglobe', 'popper', 'glossy', 'flamingo', 'partyhat']],
  souvenirs: [['snowglobe', 'postcard', 'streets'], ['globe', 'strawhat', 'shades', 'rock', 'tooter', 'duck', 'beanie']],
  wine: [['bottle', 'juice'], ['cheese', 'nuts', 'candle', 'water', 'loaf']],
  furniture: [['rug', 'lamp', 'clock'], ['vase', 'fern', 'candle', 'disco', 'cactus', 'globe']],
  antiques: [['clock', 'globe'], ['armor', 'vase', 'snowglobe', 'novel', 'lamp', 'gum']],
  beauty: [['candle', 'glossy'], ['shades', 'posies', 'tablets', 'water']],
  optician: [['shades', 'glossy'], ['novel', 'daily', 'globe', 'water']],
  cinema: [['popcorn', 'soda'], ['candy', 'bar', 'scoop', 'water']],
  theater: [['popcorn', 'lemonade'], ['candy', 'roses', 'novel', 'water']],
  garage: [['streets', 'water'], ['can', 'jerky', 'daily', 'chips', 'shades']],
  oil: [['streets', 'water'], ['can', 'coffee', 'daily', 'glossy']],
  tires: [['streets', 'water'], ['can', 'jerky', 'daily', 'coffee']],
  parts: [['streets', 'water'], ['can', 'jerky', 'chips', 'shades', 'popper']],
  luxury: [['coffee'], ['water', 'glossy', 'shades']], cycles: [['helmet', 'jerky'], ['shades', 'coffee', 'can', 'streets', 'tone']],
  dealer: [['coffee', 'streets'], ['water', 'glossy', 'shades', 'popper']],
  gym: [['water', 'banana'], ['bar', 'nuts', 'headphones', 'juice', 'tablets']],
  laundry: [['can', 'glossy'], ['chips', 'daily', 'novel', 'bar']],
  hotel: [['streets', 'water'], ['postcard', 'daily', 'bar', 'tablets', 'coffee']],
  post: [['postcard', 'streets'], ['glossy', 'daily', 'candle', 'popper']],
  bowling: [['fries', 'soda', 'slice'], ['wingsy', 'popcorn', 'lemonade', 'shake', 'candy', 'burger']],
}
export const TRADING = Object.keys(STOCK) as Trade[]
/** How many things are out at once, how much of all that fits into one's bag, how many of something one can take at once, and how many numbers there are for shops. */
export const [OUT, BAG, ATONCE, SHOPS] = [7, 12, 9, 9973]
/** The number a shop goes by here, out of the one it has on the map. */
export const shopNumber = (id: number) => Math.abs(Math.floor(id)) % SHOPS
/** What a shop has out on a day: the same for everybody. */
export function stockAt(trade: Trade, shop: number, day: number): ArticleId[] {
  const all = STOCK[trade]
  if (!all) return []
  const roll = dice(day * 31 + shop * 7 + TRADING.indexOf(trade) * 101)
  roll()
  const some = all[1].map((id) => ({ id, by: roll() })).sort((a, b) => a.by - b.by).map((o) => o.id)
  return [...all[0], ...some].slice(0, Math.max(OUT, all[0].length))
}
export const stockNow = (trade: Trade, shop: number, now: number) => stockAt(trade, shop, dayOf(now))

export const inBag = (s: Story) => Object.values(s.bag).reduce((n, m) => n + m, 0)
/** How many of something one could take, whatever it costs. */
export function roomFor(s: Story, id: ArticleId): number {
  const a = articleOf(id)
  if (a.kind === 'now') return 1
  if (a.kind === 'wear') return s.bought.includes(a.is) ? 0 : 1
  if (a.kind === 'home') return Math.max(0, Math.min(ATONCE, POST.owned - s.decor.length - s.parcels.length - Object.values(s.things).reduce((n, m) => n + m, 0)))
  // one book is one book
  if (a.keeps) return s.bag[id] || inBag(s) >= BAG ? 0 : 1
  return Math.max(0, Math.min(ATONCE, BAG - inBag(s)))
}
/** Over the counter of a shop, for whoever stands at it. */
export function shop(s: Story, trade: Trade, at: number, id: ArticleId, many: number, now: number): Story | null {
  const a = articleOf(id)
  // whoever stood there when the day was over gets what they were looking at
  if (![now, now - GRACE].some((t) => stockNow(trade, at, t).includes(id)) || many > roomFor(s, id) || s.cash < a.price * many) return null
  const paid: Story = { ...s, cash: s.cash - a.price * many }
  if (a.kind === 'bag') return { ...paid, bag: { ...s.bag, [id]: (s.bag[id] ?? 0) + many } }
  if (a.kind === 'home') return { ...paid, things: { ...s.things, [a.is]: (s.things[a.is] ?? 0) + many } }
  return a.kind === 'wear' ? wear({ ...paid, bought: [...s.bought, a.is] }, a.is, true) : paid
}
/** Uses something up out of the bag, or throws it away. */
export function useUp(s: Story, id: ArticleId): Story | null {
  const { [id]: have = 0, ...rest } = s.bag
  return have < 1 ? null : { ...s, bag: have > 1 ? { ...rest, [id]: have - 1 } : rest }
}
