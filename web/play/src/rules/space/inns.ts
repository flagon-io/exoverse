/**
 * What is left of the bridge between the worlds: its old landings, and the inn at each of them. docs/story.md, "The bridge".
 *
 * Some inns are open. In the others the lamp has been out since nobody came by any more. Whoever lights it leaves it on, and the next time
 * somebody has seen it, and there is soup.
 */
import type { BodyId } from './planets'

export type Inn = {
  /** Its site in planets.ts. */
  id: string
  /** open: somebody is there. waits: the lamp is lit and the soup is on, and nobody is there until somebody has lit a lamp elsewhere. out: nobody has been there for a very long time. */
  now: 'open' | 'waits' | 'out'
  /** What is on the marker next to the steps. */
  marker: string
  /** Who runs it, or who will: a name, a shape, their skin, and what they wear. */
  host?: { name: string; shape: string; skin: string; wear: string; lines: string[] }
  /** What there is to say about the soup. */
  soup: string
  /** Its walls, its upper story, its roof and its door. Everybody builds with what there is. */
  paint: [walls: string, upper: string, roof: string, door: string]
}
export const INNS: Inn[] = [
  { id: 'oldmars', now: 'waits', marker: 'MARS', paint: ['#f3dcb8', '#d9a878', '#8f5a48', '#5a8a86'], soup: 'It is hot. You look around, and there is still nobody. You wash the bowl', host: { name: 'Somebody at the pot', shape: 'pell', skin: '#a585dc', wear: '#c8584a', lines: [
    'Oh! I was only down in the cellar. That was three hundred thousand years, was it? Sit down, it is hot',
    'The others went out to do something. They said that they would not be long',
    'Somebody had to stay with the pot. If nobody stirs, it sticks',
    'I saw a lamp go on, out there. There has not been a new one in a while. So I thought, now they are coming, and put on my good apron',
    'What time is it? No, don’t tell me',
    'You have a hole in your sock. I can’t see it. One hears it'] } },
  { id: 'proximab', now: 'open', marker: 'HALFLIGHT', paint: ['#f6e2c4', '#8c6f9c', '#4f4a78', '#e0a83c'], soup: 'It tastes of evening. It always is, here', host: { name: 'Wick', shape: 'moth', skin: '#c9a184', wear: '#3f64a8', lines: [
    'You came in on foot? Those never paid. No? Nobody does now. Sit down anyway',
    'My mother had this inn from her mother. You can go on like that for a while. None of us ever saw the bridge whole',
    'It held up every door there was. Then somebody opened one more',
    'I light the lamp every evening. It is always evening. It is a lot of matches'] } },
  { id: 'trappiste', now: 'open', marker: 'THIRDSISTER', paint: ['#fbf0d8', '#5f9a90', '#d8583f', '#e8c35a'], soup: 'There are seven things in it, and you know two of them', host: { name: 'Obbin', shape: 'toad', skin: '#6fae8c', wear: '#d8583f', lines: [
    'Seven worlds, and you could walk to all of them before lunch. Now I can only wave',
    'The other six had inns as well. I can see their lamps from here. Four are on',
    'Six colors, as much of each. That was the whole trick. Then everybody wanted a bit of the blue',
    'Put that away. Seven worlds, seven kinds of money, and none of it any good next door. So whoever walked here got soup'] } },
  { id: 'mercury', now: 'out', marker: 'MERCURY', paint: ['#dcd0bc', '#c8a878', '#a8604c', '#7a8a5a'], soup: 'It is lukewarm. On Mercury that is an achievement', host: { name: 'Tansy', shape: 'beetle', skin: '#b8502f', wear: '#e8c35a', lines: [
    'I saw the lamp. It had been out since before my people had a word for lamp',
    'I only wanted to ask who was here. Then there was soup to make, and one thing led to another',
    'One day here is two years long. So breakfast takes a while'] } },
  { id: 'pluto', now: 'out', marker: 'PLUTO', paint: ['#d8dce4', '#9ab0c8', '#5a6e94', '#c8584a'], soup: 'You have to be quick, before it is a solid', host: { name: 'Fennimore', shape: 'grazer', skin: '#d8cbb8', wear: '#6a8ac0', lines: [
    'Somebody left a light on. Where I come from that means: come in',
    'You are my fourth guest. The first three were me, coming back from outside',
    'I found the soup frozen in the pot, with the spoon in it. I warmed it up. It was fine. I would not ask how old'] } },
  { id: 'farside', now: 'out', marker: 'NIGHTFALL', paint: ['#cfc4d0', '#a08ab0', '#5c4a78', '#4f9a94'], soup: 'It is the only warm thing for four thousand miles', host: { name: 'Murrow', shape: 'burrower', skin: '#7a6a86', wear: '#3f9a98', lines: [
    'It is never day here. One light, and I saw it from the other side of the world. Nearly',
    'I have made all the beds. There are nine. I have slept in seven, to be fair to them',
    'They broke it up for portals. A bridge that went to everybody, for doors that go to one place each'] } },
]
export const innAt = (site: string) => INNS.find((i) => i.id === site) ?? null
/** Under the bench of the old inn on Mars, from where everybody used to look at us: a round piece of metal, good for a bowl of soup. */
export const TOKEN = 'token/bench'
/** What the server remembers of it, and how often each of it counts. The last is the counter of the Layover, which was an inn as well. */
export const KEPT: [what: string, times: number][] = [...INNS.map((i): [string, number] => [`soup/${i.id}`, 1]), ['soup/layover', 1], ...INNS.filter((i) => i.now === 'out').map((i): [string, number] => [`lamp/${i.id}`, 1]), [TOKEN, 1]]
/** Whether something that is remembered belongs to this: nobody has met it, been there or read it. */
export const OURS = /^(soup|lamp|token)\//
/** How it is in there for somebody. lore: what the server remembers. */
export const stateOf = (i: Inn, lore: Record<string, number>): Inn['now'] => ((i.now === 'out' && lore[`lamp/${i.id}`]) || (i.now === 'waits' && Object.keys(lore).some((k) => k.startsWith('lamp/'))) ? 'open' : i.now)

/** What the bands of it look like now that nobody walks on it, from one edge to the other. Where the blue was there is nothing. */
export const BANDS = ['#e08a80', '#e8b07a', '#ecd98a', '#9fc894', null, '#a894cc'] as const
/** The names of the five that can still be found. */
export const NAMES = ['Red', 'Orange', 'Yellow', 'Green', null, 'Violet'] as const

/** Where people have been they would have found one, and taken it home. */
const WALKED: BodyId[] = ['earth', 'moon']
/** Where no name is on the map: whether a piece of it has come down there, in which color, and where it lies, in feet from where one lands. n: a number that belongs to the spot. */
export function scrapAt(on: BodyId, n: number): { band: number; x: number; z: number; turn: number; high: number } | null {
  if (WALKED.includes(on)) return null
  let h = [...on].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), (n | 0) ^ 0x51ab) >>> 0
  const next = () => { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = (h ^ (h >>> 12)) >>> 0; return h / 4_294_967_296 }
  next()
  if (next() > 0.2) return null
  const band = [0, 1, 2, 3, 5][Math.floor(next() * 5)]
  const [a, far] = [next() * Math.PI * 2, 55 + next() * 60]
  return { band, x: Math.cos(a) * far, z: Math.sin(a) * far, turn: next() * 6.28, high: 12 + next() * 12 }
}
