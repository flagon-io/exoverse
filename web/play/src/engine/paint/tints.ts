/** The paints of the world: rich, a little warm, in the manner of a painted map in a video game. Red stays with the network. */
import * as T from 'three'
import type { Stuff, Tone } from '@/rules/home/furniture'
import type { Point } from '@/rules/home/plan'
import type { Look } from '@/rules/earth/regions'
import { PAINTS } from '@/rules/earth/styles'
import { area } from '@/rules/earth/tile'
import { type Finish, made } from './finishes'
import type { Theme } from './solid'

/** A paint. It is the same by day and by night, which only differ in their light. */
export const tint = (_: Theme, color: string, much = 0): T.Color => (void much, new T.Color(color))
/** What the walls of a house are of. Nobody is asked: bricks are red, planks are brown, plaster is the color of sand, and everything else is boards. */
export function cladding(color: string): T.Color {
  const { h, s, l } = new T.Color(color).getHSL({ h: 0, s: 0, l: 0 }, T.SRGBColorSpace)
  const warm = h * 360
  if (s > 0.28 && l < 0.58 && (warm < 19 || warm > 345)) return made('brick', color, { wear: 1 })
  if (s > 0.24 && l < 0.58 && warm < 42) return made('planks', color, { wear: 1 })
  if (s > 0.2 && warm > 8 && warm < 62) return made('plaster', color)
  return made('clapboard', color)
}
/** What houses, roofs and front doors around here are painted in. */
export const WALLS = ['#efe3c8', '#e6c797', '#b4d0dc', '#e8a48c', '#b9d3a4', '#f0dd9c', '#a9b8dc', '#dfb9b8', '#f5efe0']
/** What nobody has made yet, from close by and from far: a sketch on blank paper. */
export const BLANK = { wall: '#e9e5dc', roof: '#d3cec5' }
export const ROOFS = ['#6d4a3a', '#56647a', '#8a4340', '#5f6b68', '#9a6a48', '#6b5a74']
const BRICKS = ['#b5694c', '#a65443', '#c0745a', '#94564a']
const STONE = '#d8cdb8'
/** From how many square feet on a building is a great one. */
const GREAT = 7000
/** What a building is painted in. stone: it is of cut stone, whatever its color. */
export type Paints = { wall: string; roof: string; stone: boolean }
/**
 * The same building has the same paint from miles away as from its front door, or a city would change color around whoever walks through it.
 * Far off nobody knows its number, only where it stands. So that decides: outline is where its corners are on its tile of the map (the
 * corner of the tile is 0, 0 and the other one 1, 1), and size how many square feet it covers.
 */
export function paintsOf(outline: readonly (readonly [u: number, v: number])[], size: number, look: Look | '' = ''): Paints {
  // by the middle of its box: the far one has fewer corners. A cell is some 25 feet wide, so that hardly any two houses share one
  const cell = (k: 0 | 1) => Math.floor(((Math.min(...outline.map((p) => p[k])) + Math.max(...outline.map((p) => p[k]))) / 2) * 64)
  const key = cell(0) + cell(1) * 97
  // where every street has a look of its own (styles.ts) there are the paints of that
  const own = PAINTS[look]
  if (own) return { wall: pick(own.walls, `w${key}`), roof: pick(own.roofs, `r${key}`), stone: false }
  // one house in five is of brick, and every third of the great ones. The other great ones are of stone
  const great = size > GREAT
  const brick = pick(great ? [1, 0, 0] : [1, 0, 0, 0, 0], `b${key}`) === 1
  return { wall: brick ? pick(BRICKS, `c${key}`) : great ? STONE : pick(WALLS, `w${key}`), roof: pick(ROOFS, `r${key}`), stone: great && !brick }
}
/** The same for a building on a tile one walks on: its sides on the plan, and the outline of the building in feet. */
export function paintsOn([[a, b], [c, d]]: readonly [Point, Point], outline: Point[], look: Look | '' = ''): Paints {
  const by = a * d - b * c
  return paintsOf(outline.map(([x, z]) => [(x * d - z * c) / by, (z * a - x * b) / by] as const), Math.abs(area(outline)), look)
}
/** What the paints of a building are on, by the look of where it is. */
export function skin(look: Look | '', { wall, roof, stone }: Paints): { wall: T.Color; roof: T.Color } {
  const own = PAINTS[look]
  if (!own) return { wall: stone ? made('ashlar', wall, { wear: 1 }) : cladding(wall), roof: made('shingles', roof, { size: 2, wear: 1 }) }
  return { wall: made(own.of, wall, { wear: own.of === 'plaster' ? 1 : 0, size: own.of === 'ashlar' ? 1.5 : 1 }), roof: made(own.tiles, roof, { size: 1.5, wear: 1 }) }
}
export const FRONTS = ['#2f8f8c', '#3f69a8', '#d08a2c', '#5f8f45', '#8a4f36', '#6d58a0']
export const LEAVES = ['#6db246', '#8fbf45', '#4fa05a', '#a3bb3e', '#79a83a']
export const NEEDLES = ['#3f8a5e', '#357a62', '#4c9160']
export const CAR_PAINT = ['#f4ecdc', '#4f8fc4', '#7fa352', '#d9a441', '#34566f', '#8d86a0', '#e07f3a', '#4aa38c']
const OUT = { grass: '#86b94a', meadow: '#97c655', road: '#59626e', kerb: '#cbc8c6', walk: '#d3cfcf', drive: '#d9d2c2', pave: '#d9d2c2', court: '#4f9a86', water: '#3fa7cf', sky: '#c4eef6' }
export const OUTSIDE: Record<Theme, typeof OUT> = { light: OUT, dark: { ...OUT, sky: '#3f2f7a' } }
/** What a yard is made of. */
export const YARD = { grass: OUT.grass, bed: '#93674a', road: OUT.road, kerb: OUT.kerb, joint: '#9c9698', walk: OUT.walk }
/** Lots side by side, on the ground and on the map. */
export const LOTS = ['#ffd166', '#6fd3d0', '#f79a7a', '#b69cf0', '#a7dd6a']
/** A house, where its plan has no colors of its own. */
export const HOUSE = { stucco: '#e9dfcb', roof: '#3d3d42', door: '#5a3526', trim: '#fffaf0', cabinet: '#f6efe0', worktop: '#b8b4ae', fence: '#fbfbf7', brick: '#b5694c', walnut: '#5e3b28', deckrail: '#8f4335', surround: '#b9a08c', wainscot: '#b58c7c' }
/** What a floor is made of, in two tones that take turns from board to board. */
export const FLOORS_IN: Record<string, [string, string]> = {
  plank: ['#a96a42', '#985c38'],
  grayplank: ['#8b8780', '#7d7973'],
  wide: ['#b98a5c', '#a97a4e'],
  board: ['#b5835a', '#a6744c'],
  tile: ['#dcd6c8', '#cbc5b8'],
  carpet: ['#cdbca4', '#c7b59c'],
  slab: ['#b9b8b4', '#b3b2ae'],
}
/** What something is made of. */
const STUFF: Record<Stuff, string> = { maple: '#d09a5c', mapleDark: '#9c6a38', mapleLight: '#deae72', stone: '#a79d8e', granite: '#3f444d', black: '#2b2c33', steel: '#c0c5cc', white: '#f7f4ec', slate: '#7a8286', terracotta: '#b8754c' }
/** A tone that says what it is on: `tile:#ffffff`, `planks@90:#8a5a3a`, `paper~1*2:#cfe0c8`, with its print, how large it is and how far it is turned. */
const PAINTED = /^([a-z]+)(?:~(\d))?(?:\*([\d.]+))?(?:@(\d+))?:(#[\da-f]{6})$/
function painted(tone: string) {
  const [, name, wear, size, turn, color] = PAINTED.exec(tone) ?? []
  return color ? made(name as Finish, color, { wear: +(wear ?? 0) as 0, size: +(size ?? 1), turn: +(turn ?? 0) }) : null
}
export const stuff = (tone: Tone) => (typeof tone !== 'string' ? null : tone.includes(':') ? painted(tone) : tone.startsWith('#') ? new T.Color(tone) : tone in STUFF ? (tone.startsWith('maple') ? made('wood', STUFF[tone as Stuff]) : new T.Color(STUFF[tone as Stuff])) : null)
/** Slate on the floor and on the wall over the counters, a different piece every time. */
export const SLATE = ['#7f8786', '#b57a52', '#6b7279', '#a08d74', '#8c7b6b', '#5f666c', '#c08a5e']
const WOOD = '#b57f4c'
/** Furniture that is of wood all through. */
const WOODEN = new Set(['table', 'shelves', 'chair', 'stool'])
const COVERED = new Set(['sofa', 'bed', 'rug', 'armchair', 'ottoman', 'recliner'])
export const CLOTHS = ['#8d8f95', '#6a8cc0', '#b8674a', '#5f8f7d', '#c9a24a', '#7a6a9a', '#a8545c', '#4d6b8a', '#8a9a5b', '#c4a78a', '#3f4f63']
const FABRIC: Record<string, string> = { sofa: '#8d8f95', chair: '#b98a54', armchair: '#6f9c74', recliner: '#93694f', bed: '#6a8cc0', ottoman: '#7d9aad', rug: '#c98f62', pool: '#2f9a6a', cattree: '#c4ab88', table: '#a8713f', shelves: '#b98a58', stool: '#94703f', office: '#4d6372' }
/** The color of a part of some furniture, from how much ink it takes and what it belongs to. */
export function fabric(theme: Theme, kind: string, tone: Tone, plain: (tone: Tone) => T.Color, /** For a house with cloth of its own. */ cloth?: string): T.Color {
  const own = stuff(tone)
  if (own) return own
  if (tone === 0.2) return made('wood', WOOD)
  if (tone === 0.1 && cloth && COVERED.has(kind)) return tint(theme, cloth)
  if (tone === 0.1) return WOODEN.has(kind) ? made('wood', FABRIC[kind]) : FABRIC[kind] ? tint(theme, FABRIC[kind], 0.36) : tint(theme, '#c9c4ba')
  if (tone === 0.03) return tint(theme, '#fbf4e4')
  return plain(tone)
}
/** The same thing always gets the same color. */
export function pick<V>(from: readonly V[], key: string | number): V {
  let h = 7
  for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return from[((h ^ (h >>> 13)) >>> 0) % from.length]
}
