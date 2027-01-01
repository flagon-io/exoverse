/**
 * What they speak out there, and how much of it one understands. Nearly everybody speaks Counter, and nobody on earth does, so until one's
 * headset is tuned (the quest `tune`) it is seen as script and heard as noise. A few speak something of their own that comes through roughly
 * until one has done something for them. Rules only, and only on this side: the words stay where they are, and whoever shows them asks here.
 *
 * The script is ours. A line runs through each word, and the signs stand on it or hang from it. Long words have a gap
 * in the middle. The same word always looks the same, and there are no letters in it to find out.
 */
import { BUILT } from '../story/journey'
import { past, QUESTS, type Story } from '../story/story'
import { veiled } from './veiled'

export { pieces, veiled } from './veiled'

export type Tongue = 'ours' | 'counter' | 'rustle' | 'glint' | 'damp' | 'drill'
/** who: by their people, as in peoples.ts. earn: what opens its channel. rough: what a word turns into as long as it isn't open. */
export type Speech = { name: string; say: string; who: string[]; earn: string; rough: Record<string, string> }
export const TONGUES: Record<Exclude<Tongue, 'ours'>, Speech> = {
  counter: { name: 'Counter', say: 'What everybody speaks to somebody else’s people. It has nine words for waiting, and none for “between”', who: [], earn: 'Hark tunes the headset', rough: {} },
  rustle: { name: 'Rustle', say: 'One word a season. They were asked for their wood in Counter once, very politely', who: ['mycel', 'grove'], earn: 'Stand in the Clearing for a while, and say nothing. They are not used to that', rough: { door: 'cut', doors: 'cuts', winter: 'time of the others', wood: 'mother', friend: 'root', friends: 'roots', soon: 'in eleven years', visitor: 'wind' } },
  glint: { name: 'Glint', say: 'Light, long and short, or in color. One doesn’t shout in it, one shines', who: ['angler', 'moth', 'cuttle'], earn: 'Light the nine lamps at Lampwharf, and leave them on for one night', rough: { dark: 'home', night: 'good part', lamp: 'word', lamps: 'words', sorry: 'nine', friend: 'fellow squinter', visitor: 'glare' } },
  damp: { name: 'Damp', say: 'It has to be wet, or it is only noise', who: ['gill', 'toad', 'lobster'], earn: 'Bring a jar of sea to a reading room, without a drop on the register', rough: { dry: 'sick', rain: 'manners', house: 'puddle', home: 'puddle', friend: 'fellow leak', visitor: 'spill', yes: 'depends on the tide' } },
  drill: { name: 'Drill', say: 'Every sentence in it is an order, the kind ones as well', who: ['knight', 'rust', 'lift'], earn: 'Give one of them the order that they have been waiting for: “At ease”', rough: { friend: 'one on the left', friends: 'row', visitor: 'relief', flowers: 'position', tired: 'at my post', hello: 'halt', goodbye: 'dismissed' } },
}
export const tongueOf = (people: string): Tongue => (Object.keys(TONGUES) as (keyof typeof TONGUES)[]).find((t) => TONGUES[t].who.includes(people)) ?? 'counter'
/** Whether the headset is tuned. */
export const tuned = (s: Story) => !BUILT.headset || past(s, 'tune')
/** Whether that channel is open. As long as nobody has written the quest that opens it, it simply is. */
export const clear = (s: Story, t: Tongue) => t === 'ours' || (tuned(s) && (t === 'counter' || !QUESTS.some((q) => q.id === `tongue:${t}`) || past(s, `tongue:${t}`)))

export function roughly(text: string, t: Exclude<Tongue, 'ours'>) {
  const { rough } = TONGUES[t]
  return text.replace(/[A-Za-z’]+/g, (w) => { const to = rough[w.toLowerCase()]; return !to ? w : /^[A-Z]/.test(w) ? to[0].toUpperCase() + to.slice(1) : to })
}
/** What somebody hears when that is said, by what they understand. Whatever shows it has to know about the script: see Heard.tsx. */
export const hear = (s: Story, text: string, t: Tongue = 'counter') => (t === 'ours' || clear(s, t) ? text : tuned(s) ? roughly(text, t) : veiled(text))
/** One sign each, in a cell of CELL by TALL, with the line at ROAD: strokes, each through its points. One point is a dot. */
export const [CELL, TALL, ROAD] = [10, 22, 12]
const SIGNS: [number, number][][][] = [
  [[[5, 12], [5, 4]]], [[[5, 12], [5, 4], [8.4, 4]]], [[[2, 12], [2.4, 7.4], [5, 5.4], [7.6, 7.4], [8, 12]]], [[[5, 12], [5, 19]]], [[[2.6, 12], [2.6, 17.4], [7.4, 17.4], [7.4, 12]]], [[[5, 6]]],
  [[[2.4, 18]], [[5, 19.4]], [[7.6, 18]]], [[[3, 4.4], [7.4, 8.6]]], [[[5, 12], [5, 6]], [[2.4, 6], [7.6, 6]]], [[[5, 12], [2.8, 14.4], [7.2, 17], [5, 19.4]]], [[[5, 3], [7.4, 5.4], [5, 7.8], [2.6, 5.4], [5, 3]]], [[[5, 12], [5, 18.6], [1.8, 18.6]]],
]
/** A word as one path to draw, as wide as it has letters. */
export function script(word: string): { d: string; wide: number } {
  const letters = [...word.toLowerCase()].filter((c) => /[\p{L}\p{N}]/u.test(c))
  const n = Math.max(1, letters.length)
  let h = letters.reduce((a, c) => (Math.imul(a, 31) + c.codePointAt(0)!) >>> 0, 7)
  let last = -1
  const signs = Array.from({ length: n }, (_, i) => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0
    let k = (h >>> 16) % SIGNS.length
    if (k === last) k = (k + 5) % SIGNS.length
    last = k
    const at = ([x, y]: [number, number]) => `${Math.round((x + i * CELL) * 10) / 10} ${y}`
    return SIGNS[k].map(([a, ...more]) => `M${at(a)}L${(more.length ? more : [[a[0] + 0.2, a[1]] as [number, number]]).map(at).join(' ')}`).join('')
  })
  const [wide, mid] = [n * CELL, Math.floor(n / 2) * CELL]
  const road = n > 5 ? `M1 ${ROAD}H${mid - 2}M${mid + 2} ${ROAD}H${wide - 1}` : `M1 ${ROAD}H${wide - 1}`
  return { d: road + signs.join(''), wide }
}
