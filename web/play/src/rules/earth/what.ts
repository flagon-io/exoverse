/**
 * What a thing on the map really is: the one place that turns tags, a shape and what lies around it into a word, and says how sure it is.
 * Where nobody can know, it says nothing: a plain building is honest, a wrong church isn't. The same as what.go on the server.
 */
import type { Point } from '../home/plan'

export type Tags = Record<string, string>
export type What =
  | 'house' | 'terrace' | 'apartments' | 'hut' | 'farmhouse'
  | 'shop' | 'mall' | 'office' | 'hotel' | 'warehouse' | 'factory' | 'kiosk'
  | 'church' | 'mosque' | 'temple' | 'synagogue' | 'shrine'
  | 'castle' | 'tower' | 'fort' | 'ruin' | 'monument'
  | 'school' | 'university' | 'hospital' | 'civic' | 'station' | 'stadium' | 'theater' | 'museum'
  | 'shed' | 'garage' | 'barn' | 'greenhouse' | 'stable' | 'boathouse' | 'hangar' | 'parking' | 'service' | 'toilets' | 'bunker'
  | 'tank' | 'silo' | 'watertower' | 'chimney' | 'windmill' | 'lighthouse'
  | 'canopy' | 'site'
/** 3: the map says so. 2: it follows from what is around it. 1: a guess from its shape. */
export type Sure = 1 | 2 | 3
export type Roof = 'flat' | 'gabled' | 'hipped' | 'pyramidal' | 'skillion' | 'dome' | 'onion' | 'round' | 'gambrel' | 'mansard'
export type Wall = 'brick' | 'stone' | 'wood' | 'glass' | 'metal' | 'concrete' | 'plaster'

/** Words of the map for one of ours: 'house: detached villa' is two of them. */
const words = <W extends string>(all: Partial<Record<W, string>>) => Object.fromEntries(Object.entries(all).flatMap(([is, own]) => (own as string).split(' ').map((w) => [w, is]))) as Record<string, W>
/** What people write behind building=. */
const BUILT = words<What>({
  house: 'house detached semidetached_house semi bungalow villa houseboat presbytery manor', terrace: 'terrace terraced row_house', apartments: 'apartments dormitory tenement residential', hut: 'cabin hut static_caravan trullo tent ger beach_hut', farmhouse: 'farm farmhouse',
  shop: 'retail shop supermarket', mall: 'mall', office: 'office commercial', hotel: 'hotel', warehouse: 'warehouse', factory: 'industrial manufacture factory', kiosk: 'kiosk',
  church: 'church chapel cathedral basilica monastery convent', mosque: 'mosque', temple: 'temple pagoda', synagogue: 'synagogue', shrine: 'shrine wayside_shrine',
  castle: 'castle palace', tower: 'tower bell_tower gatehouse', fort: 'fort fortress', monument: 'monument triumphal_arch memorial',
  school: 'school kindergarten college', university: 'university', hospital: 'hospital clinic', civic: 'civic public government townhall courthouse library fire_station police post_office community_centre sports_hall sports_centre military barracks prison',
  station: 'train_station transportation station bus_station', stadium: 'stadium grandstand', theater: 'theatre cinema entertainment', museum: 'museum',
  shed: 'shed outbuilding allotment_house', garage: 'garage garages', barn: 'barn cowshed sty farm_auxiliary agricultural', stable: 'stable', greenhouse: 'greenhouse glasshouse', boathouse: 'boathouse', hangar: 'hangar', parking: 'parking', service: 'service transformer_tower guardhouse substation', toilets: 'toilets', bunker: 'bunker',
  tank: 'storage_tank digester gasometer', silo: 'silo', watertower: 'water_tower', chimney: 'chimney', windmill: 'windmill', lighthouse: 'lighthouse', canopy: 'roof carport canopy shelter', site: 'construction',
})
/** What else says it, and says it better: building=yes with historic=castle is a castle. */
const ALSO: [key: string, says: Record<string, What>][] = [
  ['man_made', words<What>({ tank: 'storage_tank gasometer', silo: 'silo', watertower: 'water_tower', chimney: 'chimney', windmill: 'windmill', lighthouse: 'lighthouse', tower: 'tower', factory: 'works' })],
  ['historic', words<What>({ castle: 'castle palace', house: 'manor', fort: 'fort', tower: 'tower city_gate', monument: 'monument memorial tomb', church: 'church', mosque: 'mosque', temple: 'temple', shrine: 'wayside_shrine', ruin: 'aqueduct archaeological_site ruins' })],
  ['amenity', words<What>({ school: 'school kindergarten college', university: 'university', hospital: 'hospital clinic', theater: 'theatre cinema', civic: 'townhall courthouse library fire_station police post_office community_centre', toilets: 'toilets', canopy: 'shelter', station: 'bus_station', parking: 'parking' })],
  ['tourism', words<What>({ hotel: 'hotel motel hostel', museum: 'museum gallery' })],
  ['leisure', words<What>({ stadium: 'stadium', civic: 'sports_centre sports_hall' })],
  ['shop', words<What>({ mall: 'mall', shop: 'supermarket', kiosk: 'kiosk' })],
  ['railway', words<What>({ station: 'station' })],
  ['power', words<What>({ service: 'substation transformer' })],
]
const WORSHIP: Record<string, What> = words<What>({ mosque: 'muslim', synagogue: 'jewish', temple: 'buddhist hindu jain sikh taoist', shrine: 'shinto' })
/** Those that say hardly more than that somebody built it. */
const VAGUE = /^(yes|residential|religious|commercial|entertainment|transportation|civic|public|historic|service|school|hospital|military|industrial|farm_auxiliary|outbuilding)$/
/** Those that say nothing about what is in there. */
const LOOSE = /^(yes|commercial|residential|public)$/

/** The shape of an outline: square feet, how thick it is on average, how long all around, and whether it is a circle. */
export type Shape = { size: number; thick: number; around: number; round: boolean }
export function shapeOf(outline: Point[], holes: Point[][] = []): Shape {
  const long = (q: Point[]) => q.reduce((sum, [x, z], i) => sum + Math.hypot(q[(i + 1) % q.length][0] - x, q[(i + 1) % q.length][1] - z), 0)
  const inside = (q: Point[]) => Math.abs(q.reduce((sum, [x, z], i) => sum + x * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * z, 0) / 2)
  const around = long(outline)
  const size = inside(outline) - holes.reduce((sum, h) => sum + inside(h), 0)
  const edges = around + holes.reduce((sum, h) => sum + long(h), 0)
  return { size, thick: edges ? (2 * size) / edges : 0, around, round: outline.length > 7 && !holes.length && (4 * Math.PI * size) / (around * around || 1) > 0.93 }
}
/** Whether what is drawn as a building is really a wall: nobody lives in five feet, nor in eight that go on and on. */
export function isWall(t: Tags, s: Shape): boolean {
  if (/^(wall|city_wall)$/.test(t.building)) return true
  if (t['building:levels'] || !/^(yes|ruins?|historic|castle|fort)$/.test(t.building) || t.amenity || t.shop) return false
  // a small shed isn't thick either, but as long as it is wide
  return s.around > 28 && s.around > s.thick * 14 && (s.thick < 5.5 || (s.thick < 8 && s.around > s.thick * 20))
}

/** From how many floors on nobody has a home, a shop or a shed all to themselves. */
const TALL = 10
/** How many floors the map gives it, or its height makes likely. 0: it says neither. */
export const storeysOf = (t: Tags) => parseInt(t['building:levels']) || Math.round(Math.max(0, feetOf(t.height) - 4) / 12)

/** What the building is. on: whether the ground it stands on is used for something, as usesOf calls it. */
export function whatOf(t: Tags, s: Shape, on: (use: string) => boolean): { is: What; sure: Sure } | null {
  const [b, floors] = [t.building, storeysOf(t)]
  if (/^(ruins?|collapsed)$/.test(b) || (t.ruins && t.ruins !== 'no')) return { is: 'ruin', sure: 3 }
  const vague = !BUILT[b] || VAGUE.test(b)
  if (vague && (t.amenity === 'place_of_worship' || b === 'religious')) return { is: WORSHIP[t.religion] ?? 'church', sure: t.religion ? 3 : 2 }
  if (vague) for (const [key, says] of ALSO) if (says[t[key]]) return { is: says[t[key]], sure: 3 }
  // what is in it, where the map only has a word for any building: the server counted the places inside (found.go)
  const found = t['our:is'] as What | undefined
  if (found && LOOSE.test(b)) return { is: found, sure: 2 }
  if (b === 'residential') return { is: s.size < 2600 ? 'house' : 'apartments', sure: 2 }
  // whoever sells there: a small one is a shop more often than an office
  if (b === 'commercial') return { is: s.size < 9000 && floors <= 3 ? 'shop' : 'office', sure: 2 }
  if (b === 'industrial' && s.round) return { is: 'tank', sure: 2 }
  if (BUILT[b]) return { is: BUILT[b], sure: 3 }

  // the map only knows that there is something: whatever it stands on says more
  if (on('ruins')) return { is: 'ruin', sure: 2 }
  if (on('garages')) return { is: 'garage', sure: 2 }
  if (on('allotments')) return s.size < 700 ? { is: 'shed', sure: 2 } : null
  if (on('works')) return s.round ? { is: 'tank', sure: 2 } : s.size > 4000 && floors < TALL ? { is: 'warehouse', sure: 2 } : s.size < 420 ? { is: 'service', sure: 1 } : null
  if (on('farmyard')) return s.round ? { is: 'silo', sure: 2 } : s.size > 2600 ? { is: 'barn', sure: 2 } : s.size < 420 ? { is: 'shed', sure: 1 } : null
  if (on('greenhouses') && s.size > 1500) return { is: 'greenhouse', sure: 2 }
  if (s.size >= 1200) for (const [use, is] of [['hospital', 'hospital'], ['university', 'university'], ['school', 'school'], ['retail', 'shop']] as const) if (on(use) && (is !== 'shop' || floors <= 3)) return { is, sure: 2 }
  // a tower that says nothing of itself: flats where people live, and somebody's offices anywhere else
  if (floors >= TALL && s.size >= 1200) return on('homes') ? { is: 'apartments', sure: 2 } : { is: 'office', sure: 1 }
  if (s.size < 420) return floors < 4 ? { is: 'shed', sure: 1 } : null
  return on('homes') && s.size < 3600 && floors < TALL ? { is: 'house', sure: 2 } : null
}
/** Where somebody may live. */
export const HOMELY = /^(house|terrace|apartments|hut|farmhouse)$/

const SHAPES = words<Roof>({ flat: 'flat sawtooth', gabled: 'gabled saltbox double_saltbox', hipped: 'half_hipped half-hipped hipped side_hipped', pyramidal: 'pyramidal cone', dome: 'dome spherical', onion: 'onion', round: 'round', skillion: 'skillion lean_to', gambrel: 'gambrel', mansard: 'mansard' })
const MATTER = words<Wall>({ brick: 'brick', stone: 'stone sandstone limestone marble granite', wood: 'wood timber_framing log', glass: 'glass mirror', metal: 'metal steel aluminium', concrete: 'concrete cement_block', plaster: 'plaster stucco render' })
const NAMED: Record<string, string> = { white: '#f4f1ea', black: '#33312f', grey: '#9a9a98', gray: '#9a9a98', red: '#b4473a', brown: '#8a6141', yellow: '#e8cf7a', beige: '#e3d6b8', green: '#6f9464', blue: '#6d93bb', orange: '#d98a4b', pink: '#e2a9a4', cream: '#f1e7cb', silver: '#c0c3c6' }
const colorOf = (s = '') => { const v = s.toLowerCase().trim(); return /^#[0-9a-f]{6}$/.test(v) ? v : /^#[0-9a-f]{3}$/.test(v) ? `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}` : (NAMED[v] ?? '') }
/** A length on the map in feet: meters, unless it says otherwise. Nothing where it is no number. */
export function feetOf(s = ''): number {
  const v = parseFloat(s)
  return v > 0 ? Math.round(v * (/'|ft/.test(s) ? 1 : 3.28084) * 10) / 10 : 0
}
/** Feet, from the ground. */
export type Looks = { high?: number; from?: number; roof?: Roof; wall?: Wall; paint?: string; cover?: string }
/** How high it is, where it begins, and what it is made of, as far as the map says so. */
export function looksOf(t: Tags): Looks {
  const [high, from] = [feetOf(t.height), feetOf(t.min_height)]
  const [paint, cover] = [colorOf(t['building:colour']), colorOf(t['roof:colour'])]
  return {
    ...(high > 0 && high < 3000 && { high }), ...(from > 0 && (!high || from < high) && { from }),
    ...(SHAPES[t['roof:shape']] && { roof: SHAPES[t['roof:shape']] }), ...(MATTER[t['building:material']] && { wall: MATTER[t['building:material']] }), ...(paint && { paint }), ...(cover && { cover }),
  }
}

// ---------- walls and fences ----------

export type Matter = 'stone' | 'brick' | 'concrete' | 'wood' | 'metal' | 'chain' | 'iron' | 'ruin' | 'leaf'
type Fenced = { kind: 'wall' | 'city_wall' | 'retaining' | 'fence' | 'hedge' | 'rail'; of: Matter; /** Feet. */ high: number; wide: number }
/** line: where it runs. outline: all around it, for one that is as thick as the map draws it. */
export type Barrier = Fenced & { line?: Point[]; outline?: Point[] }
const BARRIERS: Record<string, [Fenced['kind'], Matter, high: number, wide: number]> = {
  wall: ['wall', 'stone', 5.5, 1], city_wall: ['city_wall', 'stone', 20, 8], retaining_wall: ['retaining', 'stone', 3, 1.2], fence: ['fence', 'metal', 4.5, 0.2], hedge: ['hedge', 'leaf', 4.5, 2.6],
  guard_rail: ['rail', 'metal', 2.4, 0.4], handrail: ['rail', 'metal', 3, 0.2], jersey_barrier: ['wall', 'concrete', 2.8, 1.8],
}
const FENCES = words<Matter>({ wood: 'wood split_rail pole slatted', chain: 'chain_link wire barbed_wire electric', iron: 'railing bars metal_bars wrought_iron', metal: 'metal', concrete: 'concrete' })
const STUFF = words<Matter>({ stone: 'stone dry_stone sandstone limestone', brick: 'brick', concrete: 'concrete cement_block', wood: 'wood', metal: 'metal steel', iron: 'iron' })
/** What kind of wall or fence it is. */
export function barrierOf(t: Tags): Fenced | null {
  const known = BARRIERS[t.barrier] ?? (/^city_?walls?$/.test(t.historic ?? '') ? BARRIERS.city_wall : null)
  if (!known) return null
  const [kind, usual, tall, wide] = known
  const [high, thick] = [feetOf(t.height), feetOf(t.width)]
  const of = kind === 'hedge' ? 'leaf' : t.ruins === 'yes' || t.historic === 'ruins' ? 'ruin' : (STUFF[t.material] ?? (kind === 'fence' ? FENCES[t.fence_type] : STUFF[t.wall]) ?? usual)
  return { kind, of, high: high ? Math.min(60, Math.max(1, high)) : tall, wide: thick ? Math.min(20, thick) : wide }
}

// ---------- the ground ----------

/** What one sees of it. */
export type Cover = 'lawn' | 'meadow' | 'field' | 'orchard' | 'vineyard' | 'graves' | 'wood' | 'scrub' | 'rock' | 'marsh' | 'plaza' | 'gravel' | 'ballast' | 'track' | 'pier'
const COVERS: [key: string, says: Record<string, Cover>][] = [
  ['man_made', words<Cover>({ pier: 'pier', plaza: 'quay', rock: 'breakwater groyne' })],
  ['natural', words<Cover>({ wood: 'wood', scrub: 'scrub', rock: 'bare_rock scree shingle', marsh: 'wetland', meadow: 'grassland heath' })],
  ['landuse', words<Cover>({ wood: 'forest', lawn: 'grass village_green recreation_ground flowerbed', graves: 'cemetery', field: 'farmland plant_nursery', meadow: 'meadow basin', orchard: 'orchard', vineyard: 'vineyard', gravel: 'construction brownfield landfill farmyard', ballast: 'railway', rock: 'quarry' })],
  ['amenity', words<Cover>({ graves: 'grave_yard' })],
  ['leisure', words<Cover>({ lawn: 'park garden dog_park golf_course common', track: 'track' })],
  ['golf', words<Cover>({ lawn: 'fairway green tee', meadow: 'rough' })],
  ['place', words<Cover>({ plaza: 'square' })],
  ['highway', words<Cover>({ plaza: 'pedestrian footway platform' })],
  ['railway', words<Cover>({ plaza: 'platform' })],
  ['historic', words<Cover>({ meadow: 'archaeological_site' })],
]
export function coverOf(t: Tags): Cover | null {
  for (const [key, says] of COVERS) if (says[t[key]]) return says[t[key]]
  return null
}
/** What an area says about the buildings on it, or nothing. */
export function usesOf(t: Tags): string {
  if (t.historic === 'archaeological_site' || t.historic === 'ruins') return 'ruins'
  const land = ({ industrial: 'works', port: 'works', garages: 'garages', allotments: 'allotments', farmyard: 'farmyard', greenhouse_horticulture: 'greenhouses', retail: 'retail', residential: 'homes' } as Tags)[t.landuse]
  return land ?? ({ school: 'school', kindergarten: 'school', college: 'school', university: 'university', hospital: 'hospital' } as Tags)[t.amenity] ?? ''
}

// ---------- what stands about ----------

export type Thing = { kind: 'bench' | 'fountain' | 'statue' | 'lamp'; at: Point }
export function thingOf(t: Tags): Thing['kind'] | null {
  if (t.amenity === 'bench') return 'bench'
  if (t.amenity === 'fountain') return 'fountain'
  if (t.highway === 'street_lamp') return 'lamp'
  if ((t.tourism === 'artwork' && /^(statue|sculpture|bust|)$/.test(t.artwork_type ?? '')) || t.historic === 'monument' || (t.historic === 'memorial' && /^(statue|bust|obelisk|column)$/.test(t.memorial ?? ''))) return 'statue'
  return null
}
export const GATE = /^(gate|entrance|lift_gate|swing_gate|kissing_gate|sally_port|stile|full-height_turnstile)$/
/** A way through a wall. open: nothing closes it. wide: for cars. */
export type Gate = { at: Point; open?: true; wide?: true }
