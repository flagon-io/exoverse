/** What people wrote about the goods of the Heap, and what its page adds to that. Only words: what a thing costs and whether one can have it is in shop.ts. */
import type { Trinket } from './shop'

type Review = [stars: 1 | 2 | 3 | 4 | 5, text: string, who: string]
export const REVIEWS: { [K in Trinket]?: Review } = {
  duck: [5, 'Told it about my week. It is still floating.', 'Mara'],
  clock: [4, 'Late by up to twelve hours, but never by more.', 'Otis'],
  cactus: [5, 'Third one. I keep drowning them.', 'Priya'],
  fish: [1, 'It sings when nobody has asked. It is singing now.', 'Hal, 3 a.m.'],
  lamp: [4, 'I have been watching it since Tuesday. What day is it?', 'June'],
  rug: [2, 'The room came apart anyway.', 'Dmitri'],
  globe: [5, 'We went there on vacation. Lovely beaches.', 'The Okafors'],
  button: [1, 'Pressed it. Nothing. Pressed it 400 more times to be sure.', 'Lena'],
  flamingo: [3, 'Ordered one. There are nine. I am not angry.', 'Walt'],
  gnome: [4, 'He was facing the other way this morning.', 'Ruth'],
  rock: [5, 'My geologist cried.', 'Sam'],
  gum: [2, 'Won a gumball from 1987. Ate it. Two stars.', 'Teddy'],
  wavy: [5, 'He waved. I waved. We have been out here for hours.', 'Gus'],
  armor: [3, 'It was in the hall. Now it is in the kitchen.', 'Imogen'],
  disco: [5, 'I dust under it. Every time, a party.', 'Carl'],
  bones: [4, 'Four stars, because of the bone left over.', 'A museum'],
  throne: [5, 'My meetings got shorter.', 'Bea'],
  volcano: [1, 'Do not keep it in a pocket.', 'Wes, formerly of trousers'],
  vase: [4, 'I did ask them why. I should not have.', 'Nadia'],
  fern: [5, '…', 'The fern'],
  candle: [5, 'Smells just like the picture.', 'Joel'],
  snowglobe: [3, 'Somebody in there has started to shovel.', 'Kit'],
  butler: [2, 'He bows. I bow. Nobody has made tea.', 'Lady P.'],
  machine: [5, 'Works. I am writing this from the future.', 'Ned, just now'],
  pineapple: [1, 'I pulled the leaf.', 'Bertram’s cousin'],
  gem: [2, 'The cat prefers the box.', 'Anonymous, owner of a cat'],
  moon: [4, 'Quiet. No neighbors. No air either, they could mention that.', 'M.'],
}
/** One of them per thing, always the same one, so that it reads like a fact. */
const NUDGES = [
  'Only 1 left. There is always only 1 left', 'Others who looked at this also looked at the ceiling', '3 people are looking at this. They are all you', 'Buy two and you have two',
  'Free returns, if you carry it there', 'Somebody in your street has one. They seem happier', 'Bestseller, in a list we made ourselves', 'Was twice the price for one minute last night',
  'Ships in a box inside a larger box', 'Rated as an object by four in five people', 'Goes with everything, if you turn off the light', 'Hot tubs and grills are in the Editor. We only do what fits in a box',
]
export const nudge = (n: number) => NUDGES[((n * 7) % NUDGES.length + NUDGES.length) % NUDGES.length]
/** What is missing, in days of honest work. */
export function short(price: number, cash: number, pay: number): string {
  const n = Math.ceil((price - cash) / pay)
  return n <= 1 ? 'One more email and it is yours' : n < 100 ? `${n} more emails and it is yours` : n < 20_000 ? `${n.toLocaleString('en-US')} more emails. You type well` : `${n.toLocaleString('en-US')} more emails. Or a rich aunt`
}
