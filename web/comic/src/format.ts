/**
 * What an issue of a comic is made of: the one format, for the site and for the game. The pictures are staged in web/play/tools/film, and every
 * word lies over them as real text. Where the pictures are, the host says, by `pics`.
 *
 * It is a book. On a large screen two pages lie open next to each other, 72 wide and 90 high each, with the spine at 72: what is read first is on the
 * left one. Both together are one leaf here. On a phone it is one page, 100 wide, and as high as it says. Whatever is called wide or tall belongs to one
 * of the two.
 */
export type Spot = [x: number, y: number]
type Both<A> = { wide: A; tall: A }
export type Words = {
  /** Between two stars it is said louder: *this*. */
  text: string
  /** Who says it. Without a name it is told, in a box. */
  who?: string
  /** How it sounds. square: loud and flat, out of a machine. left, right: somebody with two halves of a mouth, each with its own letters. card: told, and written on a postcard. */
  voice?: 'square' | 'left' | 'right' | 'card'
  /** Where the middle of it is, in hundredths of its panel. tall: on a phone, if that is another place. */
  at: Spot; tall?: Spot
  /** How wide it gets at most, in the page's own measure. */
  wide?: number; tallWide?: number
  /** The mouth it comes from, in hundredths of the picture. */
  to?: Spot
}
/** A sound, drawn: how high its letters are, how far it is turned, and how much larger its last letter is than its first. */
export type Loud = { text: string; at: Spot; tall?: Spot; high: number; tallHigh?: number; turn?: number; grow?: number; color: string; /** Whoever comes out of the panel stands in front of it. */ under?: boolean; /** It ought to be there and isn't: only its outline is left. */ gone?: boolean }
export type Panel = {
  /** What it is called in the layout of its page. */
  on: string
  /** Its name among the pictures, without what comes after the dot, and its size. A panel without one is a frame around bare paper. */
  pic?: string; size: [number, number]
  /** What it looks like from very far away: one color, which stands in the panel until the picture is there. Written by web/play/tools/tints.ts. */
  tint?: string
  /** It moves as well. */
  moves?: boolean
  /** Whoever comes out of the panel, from <pic>-out, and over which edge. */
  out?: 'up' | 'down' | 'all'
  /** What can be seen, for whoever can't. */
  seen: string
  /** Which part of the picture matters most where it doesn't fit, in hundredths, and how much larger it is than it would have to be. */
  focus?: Spot; tallFocus?: Spot; grow?: number; tallGrow?: number
  /** Lines that run towards something: where, and how far away from it they end. */
  lines?: { at: Spot; from: number; color?: string }
  loud?: Loud[]
  words: Words[]
}
/** Corners, one after the other from the upper left: x, y, x, y… What reaches beyond the page is cut off by it. */
export type Corners = number[]
/** Which corners belong to which panel. A later panel lies on top of an earlier one. high: how high the page is, on a phone. */
/** Two pages that lie open together. */
export type Leaf = Both<Record<string, Corners>> & { high: number; sound: Sound; panels: Panel[]; /** The cover is one page, 100 by 125, and says what it costs. */ cover?: { title: string[]; issue: string; price: string; tag: string; ink: string; /** The story so far, for whoever hasn't read the issues before. It isn't there while the issue stands on a shelf. */ before?: string } }
/** Pages that somebody doesn't have: how many, and how to get them. It is one blank sheet, however many they are. */
export type Gap = { gap: number; say: string }
export type Sheet = Leaf | Gap
export const isGap = (s: Sheet | undefined): s is Gap => !!s && 'gap' in s
/** The number of the first page on every sheet, and how many pages there are: two that lie open together are two. The cover has none. */
export function numbers(sheets: Sheet[]) {
  let all = 0
  const first = sheets.map((s) => { const n = all + 1; all += isGap(s) ? s.gap : s.cover ? 0 : 2; return n })
  return { first, all }
}
export type Sound = 'water' | 'portal' | 'night' | 'crowd' | 'diner'
/** Where a picture is. Those of the comics are avif, which is half as large; those that the site has by itself are webp. */
export const picture = (pics: string, name: string) => `${pics}${name}.${pics === '/film/' ? 'webp' : 'avif'}`
/** The words as they are read out. */
export const plain = (text: string) => text.replaceAll('*', '')
