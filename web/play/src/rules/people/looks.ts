/** How a player looks: everything one can choose about oneself. */
import { z } from '../base/zod'
import { dice } from '../base/rough'

export const SKINS = ['#f3d3b8', '#f0c9a6', '#e8bd98', '#d09f78', '#a97650', '#7c5238', '#54362a', '#a9c7a0', '#9fb4d8']
export const HAIRS = ['#2f2a2b', '#4a3528', '#8a5a3c', '#a9713f', '#d9b25f', '#c0563a', '#c9c2b4', '#f4f1e8', '#6fb8d6', '#d98fa9', '#7c6bb0']
export const CLOTHES = ['#f2c14e', '#e79a5b', '#c9542f', '#d98fa9', '#a58fc9', '#5f94b8', '#7fb7be', '#2f8f8c', '#9ac17c', '#f1ead6', '#8a7a63', '#5b6f8c', '#4d5a55', '#2f3440']
/** Frames for glasses, black first. */
export const FRAMES = ['#1d1526', '#7c4a2c', '#c9542f', '#d9a441', '#2f8f8c', '#4a6fb5', '#8a5fb0', '#d98fa9', '#f1ead6']
export const CUTS = { mop: 'Messy', short: 'Short', quiff: 'Quiff', spikes: 'Spikes', long: 'Long', tail: 'Ponytail', bun: 'Bun', curls: 'Curls', mohawk: 'Mohawk', bob: 'Bob', waves: 'Waves', braid: 'Braid', pigtails: 'Pigtails', afro: 'Afro', bald: 'None' } as const
export const HATS = { none: 'None', cap: 'Cap', beanie: 'Beanie', cowboy: 'Cowboy', helmet: 'Helmet' } as const
export const BEARDS = { none: 'None', stubble: 'Stubble', scruff: 'Scruff', mustache: 'Mustache', full: 'Full', long: 'Long' } as const
export const EYEWEAR = { none: 'None', round: 'Round', square: 'Square', big: 'Oversized', cat: 'Cat eye', half: 'Reading', shades: 'Sunglasses', goggles: 'Goggles' } as const
export const TOPS = { shirt: 'Shirt', stripes: 'Stripes', tee: 'Two-tone', hoodie: 'Hoodie', coat: 'Lab coat', jacket: 'Jacket', blouse: 'Blouse', tank: 'Tank top', dress: 'Dress', sundress: 'Summer dress', gown: 'Long dress' } as const
/** Those of them that leave nothing to wear below. */
export const isDress = (top: keyof typeof TOPS) => top === 'dress' || top === 'sundress' || top === 'gown'
export const BOTTOMS = { trousers: 'Trousers', shorts: 'Shorts', leggings: 'Leggings', skirt: 'Skirt', longskirt: 'Long skirt' } as const
export const FOOTWEAR = { sneakers: 'Sneakers', flats: 'Flats', heels: 'Heels', boots: 'Boots' } as const
export const LASHES = { none: 'Plain', some: 'Lashes', long: 'Long lashes' } as const
export const BROWS = { usual: 'Usual', fine: 'Fine', bushy: 'Bushy' } as const
export const EARRINGS = { none: 'None', studs: 'Studs', hoops: 'Hoops', drops: 'Drops' } as const
export const LIPRINGS = { none: 'None', one: 'One', pair: 'Pair' } as const
export const LIPS = ['#c4283a', '#e0564a', '#d9627f', '#b3476b', '#8a2f4a', '#9a5a4a', '#5a2a4a', '#2f8f8c']
export const SHADOWS = ['#8a5fb0', '#5f94b8', '#2f8f8c', '#d98fa9', '#c9813f', '#8a5a4a', '#4a4660', '#d9b25f']
export const METALS = ['#e0b040', '#d5dbe4', '#d98f78', '#c4283a', '#2f8f8c', '#7c6bb0', '#f7f1e2', '#1d1526']
export const BUILDS = { slim: 'Slim', usual: 'Usual', broad: 'Broad' } as const
/** How wide each of those is, where 1 is the usual, and how narrow and how wide anybody can be. */
export const WIDE = { slim: 0.84, usual: 1, broad: 1.24 } as const
export const [NARROWEST, WIDEST] = [0.72, 1.44]
export const HEADS = { long: 'Long', bean: 'Bean', wedge: 'Wedge', drop: 'Pear', block: 'Block', jowl: 'Jowls', oval: 'Oval', heart: 'Heart' } as const
export const NOSES = { hook: 'Hooked', droop: 'Long', bump: 'Bump', point: 'Pointed', broken: 'Broken once', potato: 'Potato', button: 'Button' } as const
/** What a face does while nothing happens. */
export const RESTING = { neutral: 'Nothing', happy: 'Glad', curious: 'Curious', smug: 'Smug', bored: 'Bored', suspicious: 'Suspicious', annoyed: 'Annoyed', worried: 'Worried' } as const
const keys = <T extends object>(o: T) => z.enum(Object.keys(o) as [keyof T & string, ...(keyof T & string)[]])
const color = z.string().regex(/^#[0-9a-f]{6}$/i)

export const LOOKS = z.strictObject({
  skin: color, hair: color, cut: keys(CUTS), beard: keys(BEARDS), hat: keys(HATS), hatColor: color, eyewear: keys(EYEWEAR),
  top: keys(TOPS), topColor: color, bottom: keys(BOTTOMS), bottomColor: color, shoes: color, build: keys(BUILDS),
  /** Of the frame. Black, unless it says something else. */
  frame: color.optional(),
  /** Of the beard. That of the hair, unless it says something else. */
  beardColor: color.optional(),
  /** Their body, once they have chosen it. Until then it follows from their skin and their build: see nature in scene/people/person.ts. wide: how wide they are, instead of the build. belly and stoop: from 0 to 1. */
  wide: z.number().min(0.7).max(1.5).optional(), belly: z.number().min(0).max(1).optional(), stoop: z.number().min(0).max(1).optional(),
  /** From -1, all shoulders, to 1, all hips, and how full the chest is, from 0 to 1. Nobody is asked what that makes them: whatever there is to choose fits everybody. */
  shape: z.number().min(-1).max(1).optional(), chest: z.number().min(0).max(1).optional(),
  head: keys(HEADS).optional(), nose: keys(NOSES).optional(), mood: keys(RESTING).optional(),
  lashes: keys(LASHES).optional(), brows: keys(BROWS).optional(),
  /** On the lips and on the lids: nothing, unless it says a color. */
  lips: color.optional(), shadow: color.optional(),
  earrings: keys(EARRINGS).optional(), lipring: keys(LIPRINGS).optional(), metal: color.optional(),
  footwear: keys(FOOTWEAR).optional(),
  /** Feet from the floor to the top of the head. */
  tall: z.number().min(3.2).max(7),
})
export type Looks = z.infer<typeof LOOKS>
export const PLAIN: Looks = { skin: '#f3d3b8', hair: '#4a3528', cut: 'mop', beard: 'none', hat: 'none', hatColor: '#2f8f8c', eyewear: 'none', top: 'shirt', topColor: '#c9542f', bottom: 'trousers', bottomColor: '#4d5a55', shoes: '#f1ead6', build: 'usual', tall: 5.8 }

/** Somebody who grins, with their hair up. The first there is to start from. */
export const FIRST: Looks = { ...PLAIN, skin: '#f0c9a6', hair: '#c39a5c', cut: 'quiff', beard: 'scruff', beardColor: '#b08150', top: 'tee', topColor: '#aebfca', bottom: 'trousers', bottomColor: '#4a5a74', shoes: '#f1ead6', head: 'long', nose: 'point', mood: 'happy', brows: 'bushy', wide: 1, belly: 0.1, stoop: 0.15, shape: -0.5, chest: 0 }

/** What a passer-by can have grown. A beard that is new to the list would give every one of them another one. */
const GROWN = { none: 0, stubble: 0, mustache: 0, full: 0, long: 0 }
/** Somebody. The same number is always the same person. */
export function someone(seed: number): Looks {
  const roll = dice(Math.round(seed) + 1)
  const one = <V>(from: readonly V[]) => from[Math.floor(roll() * from.length)]
  const key = <T extends object>(o: T) => one(Object.keys(o) as (keyof T)[])
  const some = <T extends object>(o: T, often: number) => (roll() < often ? key(o) : ('none' as keyof T))
  const plain: Looks = {
    skin: one(SKINS.slice(0, 7)), hair: one(HAIRS.slice(0, 7)), cut: one(['mop', 'short', 'spikes', 'long', 'tail', 'bun', 'curls', 'mohawk', 'bald'] as const), beard: some(GROWN, 0.25) as Looks['beard'], hat: some(HATS, 0.25) as Looks['hat'], hatColor: one(CLOTHES), eyewear: some(EYEWEAR, 0.25) as Looks['eyewear'],
    top: one(['shirt', 'shirt', 'stripes', 'hoodie', 'jacket', 'dress'] as const), topColor: one(CLOTHES), bottom: roll() < 0.25 ? 'shorts' : 'trousers', bottomColor: one(CLOTHES.slice(9)), shoes: one(['#f4f1e8', '#2f3440', '#8a5a3c', '#c9542f']), build: key(BUILDS), tall: Math.round((4.8 + roll() * 1.7) * 20) / 20,
  }
  // some lean one way, some the other, and some take whatever they like from both. Dice of their own, so that whoever was somebody before stays that
  const more = dice(Math.round(seed) + 70001)
  const pick = <V>(from: readonly V[]) => from[Math.floor(more() * from.length)]
  const [way, dressed] = [more(), more()]
  const about = (low: number, high: number) => Math.round((low + more() * (high - low)) * 10) / 10
  if (way < 0.42) return { ...plain, shape: about(-0.9, 0), ...(plain.top === 'dress' && { top: pick(['shirt', 'hoodie', 'jacket'] as const) }), brows: pick(['usual', 'usual', 'bushy'] as const), footwear: pick(['sneakers', 'sneakers', 'boots'] as const) }
  const both = way > 0.88
  return {
    ...plain, ...(!both && { beard: 'none' as const }), shape: about(both ? -0.6 : 0.2, 1), chest: about(both ? 0 : 0.3, both ? 0.6 : 1),
    ...(more() < 0.75 && { cut: pick(['long', 'tail', 'bun', 'curls', 'bob', 'waves', 'braid', 'pigtails', 'afro', 'short'] as const) }),
    head: pick(['oval', 'heart', 'oval', 'heart', 'bean', 'drop', 'wedge', 'long'] as const), nose: pick(['button', 'button', 'point', 'droop', 'bump', 'hook'] as const),
    lashes: pick(['some', 'some', 'long', 'none'] as const), brows: pick(['fine', 'fine', 'usual'] as const),
    ...(more() < 0.5 && { lips: pick(LIPS.slice(0, 6)) }), ...(more() < 0.25 && { shadow: pick(SHADOWS) }), ...(more() < 0.5 && { earrings: pick(['studs', 'hoops', 'drops'] as const), metal: pick(METALS.slice(0, 3)) }),
    ...(dressed < 0.35 ? { top: pick(['dress', 'dress', 'sundress', 'sundress', 'gown'] as const) } : { ...(plain.top === 'dress' || dressed < 0.7 ? { top: pick(['blouse', 'tank', 'stripes', 'jacket'] as const) } : {}), bottom: pick(['trousers', 'trousers', 'skirt', 'skirt', 'leggings', 'longskirt', 'shorts'] as const) }),
    footwear: pick(['sneakers', 'flats', 'heels', 'boots'] as const),
  }
}
