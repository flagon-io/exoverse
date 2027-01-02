/**
 * How the houses of a region are built and painted, as plain numbers: see regions.ts for which region is where, and scene/homes/facade.ts
 * for how they are drawn. A town house is any building that is no small house with a garden: taller than two floors, wall to wall with the
 * next one, or large. Everything without a look of its own is built in the plain one, which is that of ''.
 *
 * To add a style: a line here, its paints in PAINTS, and the look in regions.ts.
 */
import type { Look } from './regions'
import type { Building } from './tile'

export type Style = {
  /** What is on top. parapet: flat, behind a low wall. hip: tiles that slope to all sides. mansard: steep slate with windows in it. gable: steps up to a point at the street. */
  roof: 'parapet' | 'hip' | 'mansard' | 'gable'
  /** From how many floors on it is a flat one after all. */ flatFrom: number
  /** The windows: how wide and high, and how far from one to the next, in feet. */ window: [wide: number, high: number, step: number]; bars: number
  shutters?: string[]; /** The part of the houses that has balconies. */ balconies?: number
  /** A band around the top, how high and how far it sticks out, and one over the ground floor. */ cornice: [high: number, deep: number]; belt: boolean
  /** The trim around windows and along the bands, and what the ground floor is painted in, if it is another color. */ trim: string; ground?: string
  /** What stands on the roof, or hangs on the wall. */ extras: ('chimneys' | 'tank' | 'escape' | 'boxes' | 'hoist' | 'plants')[]
  /** How a shop says its name: on a board over the window, or in large neon on the roof. */ sign: 'board' | 'neon' | 'stack'
  /** Whether a shop has a parking lot even where the map has none. */ lots: boolean
  /** How much of a front one shop takes at most, in feet. */ front: number
}
const PLAIN: Style = { roof: 'parapet', flatFrom: 0, window: [5.4, 5.6, 11], bars: 1, cornice: [1.4, 0.7], belt: true, trim: '#f3eee2', extras: ['boxes'], sign: 'board', lots: true, front: 400 }
export const STYLES: Record<Look | '', Style> = {
  '': PLAIN,
  american: { ...PLAIN, sign: 'neon' },
  rome: { roof: 'hip', flatFrom: 8, window: [3.4, 6, 9.2], bars: 1, shutters: ['#4f6b4a', '#5a4232', '#6d7f6a', '#7a5a3e'], balconies: 0.12, cornice: [1.7, 1.5], belt: true, trim: '#f0e4cb', ground: '#cdb794', extras: ['chimneys', 'plants'], sign: 'board', lots: false, front: 38 },
  paris: { roof: 'mansard', flatFrom: 11, window: [3.6, 7.4, 8.6], bars: 1, balconies: 0.85, cornice: [1.5, 1.3], belt: true, trim: '#f4ecd8', extras: ['chimneys'], sign: 'board', lots: false, front: 38 },
  london: { roof: 'parapet', flatFrom: 0, window: [3.8, 6.4, 9.4], bars: 1, cornice: [1.5, 0.8], belt: true, trim: '#f6f1e6', ground: '#efe8d8', extras: ['chimneys'], sign: 'board', lots: false, front: 38 },
  dutch: { roof: 'gable', flatFrom: 7, window: [3.9, 6.6, 7.6], bars: 2, cornice: [1, 0.6], belt: false, trim: '#f6f1e6', extras: ['hoist', 'chimneys'], sign: 'board', lots: false, front: 36 },
  newyork: { roof: 'parapet', flatFrom: 0, window: [3.7, 6, 8.8], bars: 1, cornice: [2.6, 1.6], belt: true, trim: '#d9cbb0', ground: '#8a7f73', extras: ['escape', 'tank', 'boxes'], sign: 'board', lots: false, front: 46 },
  tokyo: { roof: 'parapet', flatFrom: 0, window: [6.2, 4.8, 9.6], bars: 0, balconies: 0.3, cornice: [0.7, 0.3], belt: false, trim: '#dfe2e2', extras: ['boxes', 'tank'], sign: 'stack', lots: false, front: 44 },
  central: { roof: 'hip', flatFrom: 8, window: [3.8, 6, 8.8], bars: 2, balconies: 0.08, cornice: [1.3, 0.9], belt: true, trim: '#fbf6e8', extras: ['chimneys'], sign: 'board', lots: false, front: 42 },
  south: { roof: 'hip', flatFrom: 5, window: [3.5, 6.6, 9.2], bars: 1, shutters: ['#3f7a86', '#5a7f4f', '#8a5a34', '#f3ecdc'], balconies: 0.6, cornice: [1.2, 1], belt: false, trim: '#fffaf0', extras: ['plants'], sign: 'board', lots: false, front: 40 },
}
/** What they are painted in, and what the walls and roofs are of: names of finishes.ts. The same from far away. */
export const PAINTS: Partial<Record<Look | '', { walls: string[]; of: 'plaster' | 'brick' | 'ashlar' | 'concrete'; roofs: string[]; tiles: 'tiles' | 'shingles' | 'plates' | 'concrete' }>> = {
  rome: { walls: ['#dba566', '#d18d62', '#cd8068', '#e2bd8e', '#dcaa90', '#e6cc9f', '#c98f6e'], of: 'plaster', roofs: ['#b8694a', '#a95e42', '#c27a54'], tiles: 'tiles' },
  paris: { walls: ['#e8dec6', '#dfd2b6', '#eee5d2', '#dccfb4', '#e6d8bd'], of: 'ashlar', roofs: ['#72808f', '#687482', '#7d8a97'], tiles: 'plates' },
  london: { walls: ['#a96d50', '#bd9468', '#96604a', '#c4a57c', '#a87f5e'], of: 'brick', roofs: ['#565c68', '#625f66'], tiles: 'shingles' },
  dutch: { walls: ['#91503f', '#7a4a3e', '#a86850', '#6a5650', '#b98264'], of: 'brick', roofs: ['#b5644a', '#5b616c', '#a55a42'], tiles: 'tiles' },
  newyork: { walls: ['#a35848', '#8a4d3f', '#b37258', '#97705e', '#c4ac8b', '#8f5a48'], of: 'brick', roofs: ['#77757a', '#85817c', '#6d6a6e'], tiles: 'concrete' },
  tokyo: { walls: ['#e6e3db', '#d3d7d6', '#dccfbe', '#c3c7c9', '#eeeae0', '#b7ada2'], of: 'concrete', roofs: ['#98a0a4', '#a9a8a1'], tiles: 'concrete' },
  central: { walls: ['#ebdcae', '#e2c8a6', '#d9ddc6', '#e8cdbd', '#d2d9dc', '#f1e8d3'], of: 'plaster', roofs: ['#a75f48', '#8f5344', '#71625e'], tiles: 'tiles' },
  south: { walls: ['#f5efe0', '#ecdfc5', '#ebcfa8', '#f7f2e5', '#e0b696'], of: 'plaster', roofs: ['#bd7350', '#ad664a'], tiles: 'tiles' },
}
/** Feet from the pavement to the floor over the shops, and between the floors over that. */
export const GROUND = 14
const FLOOR = 11.6
const TALL = 36 // feet; no floor is higher than that, but for a hall that is all of one
const HOMES = new Set(['house', 'hut', 'farmhouse', 'shed', 'garage', 'barn', 'stable', 'boathouse', 'greenhouse', 'canopy', 'service', 'toilets', 'kiosk'])
/** What may be one great room, however high. */
const ONE = new Set(['church', 'mosque', 'temple', 'synagogue', 'shrine', 'stadium', 'hangar', 'factory', 'warehouse', 'theater', 'station'])
type Known = Pick<Building, 'kind' | 'levels'> & { joined?: true; is?: string; look?: string; high?: number; trade?: string }
/** What is only sketched until somebody has made it: what people live or work in. */
const SKETCHED = new Set(['house', 'terrace', 'apartments', 'hut', 'farmhouse', 'office', 'warehouse', 'factory', 'service', 'shed', 'garage', 'barn', 'stable', 'greenhouse', 'boathouse', 'parking',
  // and what is everybody's: a dome of ours on a church down the street is no better a guess than none
  'church', 'mosque', 'temple', 'synagogue', 'shrine', 'school', 'university', 'hospital', 'civic', 'museum', 'theater', 'station', 'mall', 'hotel', 'shop', 'kiosk', 'stadium', 'hangar', 'site'])
/** Whether its walls and roof are blank paper. A shop has a front of ours on it, but nobody knows the house behind that: in color it would stand among all the others like a toy. */
export const onPaper = (b: { kind: Building['kind']; is?: string }) => b.kind !== 'roof' && (!b.is || SKETCHED.has(b.is))
/**
 * Whether nobody knows what it looks like: no home of a player, no model and no shop. It is drawn as
 * what is known of it, an outline and a height, on blank paper, with a door and windows sketched on it as anybody would draw a house.
 */
export const isPlain = (b: { kind: Building['kind']; is?: string; trade?: string; parts?: unknown[]; made?: unknown }) => !b.made && onPaper(b) && !b.trade && !b.parts?.length
/** Whether it is a town house, and no house with a garden around it. */
export const isTown = (b: Known) => b.kind === 'hall' || (b.kind === 'house' && ((b.levels ?? 1) >= 3 || (b.high ?? 0) > 30 || (!!b.joined && !!b.look && b.look !== 'american') || (!!b.is && !HOMES.has(b.is))))
/** How many floors a town house has, and how high its walls are. */
export function floorsOf(b: Known): { floors: number; eave: number } {
  // the map may have a tower of 350 feet with one floor in it: then it is the height that somebody has measured
  const told = b.levels && !(b.high && b.high > 60 && b.high / b.levels > TALL && !ONE.has(b.is ?? '')) ? b.levels : undefined
  const floors = Math.max(1, Math.min(160, Math.round(told ?? (b.high ? (b.high - 4) / 12 : b.joined && !b.trade ? 2 : 1))))
  return { floors, eave: b.high && b.high > 9 ? b.high : GROUND + 2 + FLOOR * (floors - 1) }
}
/** How high it is up to the top, as it is drawn, or close to that. */
export const highOf = (b: Known) => b.high ?? (isTown(b) ? floorsOf(b).eave : b.kind === 'shed' ? 9 : b.kind === 'roof' ? 12 : 9 * (b.levels ?? 1) + 8)
