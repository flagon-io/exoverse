/**
 * The places everybody shares: which building near a home is the one to know, where the Visitors' Bureau next to it goes, and what
 * ground nobody can own. All of it comes out of open map data, so every street on earth has them without anybody building them.
 */
import { close } from '../home/fit'
import { inside, turned } from '../home/house'
import type { Point } from '../home/plan'
import { type Element, type MapTile, middle } from './tile'
import type { Spot } from '../play/walk'

/** Tiles on a side of a district. Each has one mark and one Bureau, a few miles from the next: a drive, not a trip. */
export const DISTRICT = 16

type Kind = { id: string; /** What one calls it. */ what: string; worth: number; is: (t: Record<string, string>) => boolean; /** Whether it goes by its own name. The rest is named after whoever pays for it. */ own?: true }
const one = (key: string, ...values: string[]) => (t: Record<string, string>) => values.includes(t[key])
const KINDS: Kind[] = [
  { id: 'capitol', what: 'the capitol', worth: 9, own: true, is: (t) => t.building === 'capitol' || (t.office === 'government' && t.government === 'legislative' && !!t.wikidata) },
  { id: 'lighthouse', what: 'the lighthouse', worth: 7, own: true, is: one('man_made', 'lighthouse') },
  { id: 'castle', what: 'the castle', worth: 7, own: true, is: one('historic', 'castle', 'fort', 'palace', 'city_gate') },
  { id: 'windmill', what: 'the mill', worth: 5, own: true, is: one('man_made', 'windmill') },
  { id: 'observatory', what: 'the observatory', worth: 5, own: true, is: one('man_made', 'observatory') },
  { id: 'townhall', what: 'the city hall', worth: 5, own: true, is: one('amenity', 'townhall') },
  { id: 'courthouse', what: 'the courthouse', worth: 4, own: true, is: one('amenity', 'courthouse') },
  { id: 'monument', what: 'the monument', worth: 4, own: true, is: one('historic', 'monument', 'ruins', 'archaeological_site', 'building', 'mill') },
  { id: 'museum', what: 'the museum', worth: 4, own: true, is: one('tourism', 'museum') },
  { id: 'tower', what: 'the tower', worth: 3, own: true, is: one('man_made', 'tower', 'water_tower') },
  { id: 'library', what: 'the library', worth: 3, own: true, is: one('amenity', 'library') },
  { id: 'station', what: 'the old station', worth: 3, own: true, is: one('building', 'train_station') },
  { id: 'stadium', what: 'the stadium', worth: 4, is: one('leisure', 'stadium') },
  { id: 'zoo', what: 'the zoo', worth: 4, is: one('tourism', 'zoo', 'aquarium') },
  { id: 'rides', what: 'the theme park', worth: 3, is: one('tourism', 'theme_park') },
  { id: 'theatre', what: 'the theater', worth: 2, is: one('amenity', 'theatre', 'arts_centre') },
]
/** What the map is asked for, as Overpass wants it: only what could be a mark, and only with a name. */
export const MARKED = [
  ['tourism', 'museum|zoo|aquarium|theme_park'], ['historic', 'castle|fort|palace|city_gate|monument|ruins|archaeological_site|building|mill'], ['amenity', 'townhall|courthouse|library|theatre|arts_centre'],
  ['man_made', 'lighthouse|windmill|observatory|tower|water_tower'], ['leisure', 'stadium'], ['office', 'government'], ['building', 'capitol|train_station'],
].map(([k, v]) => `nwr["${k}"~"^(${v})$"]["name"];`).join('')

/** Where nobody goes for fun: a prayer, a lesson, a hospital bed and a grave are left in peace, and so is whoever lives in an old house. */
const QUIET = (t: Record<string, string>) => /^(place_of_worship|school|kindergarten|hospital|clinic|hospice|prison|grave_yard|monastery|shelter|social_facility)$/.test(t.amenity ?? '') || !!t.religion || !!t.healthcare || t.landuse === 'cemetery' || /^(memorial|tomb|wayside_cross|wayside_shrine)$/.test(t.historic ?? '') || !!t.memorial || /^(church|cathedral|mosque|synagogue|temple|chapel|house|residential|apartments|school|hospital|prison)$/.test(t.building ?? '') || /^(private|no)$/.test(t.access ?? '') || !!t.military || 'abandoned' in t

export type Known = { id: number; kind: string; name: string; lat: number; lon: number; /** How well known it is. */ fame: number }
/** How well known a place is: what it is, and whether an encyclopedia has something to say about it. */
export function fame(t: Record<string, string>): { kind: Kind; fame: number } | null {
  if (QUIET(t)) return null
  const kind = KINDS.find((k) => k.is(t))
  if (!kind) return null
  const tongues = Object.keys(t).filter((k) => /^name:[a-z]{2}$/.test(k)).length
  return { kind, fame: kind.worth + (t.wikipedia ? 5 : 0) + (t.wikidata ? 2 : 0) + Math.min(3, tongues) }
}
/** The places of a district by how well known they are. The same map always gives the same order. */
export function known(all: (Element & { center?: { lat: number; lon: number } })[]): Known[] {
  return all.flatMap((e): Known[] => {
    const f = fame(e.tags ?? {})
    const at = e.lat !== undefined && e.lon !== undefined ? { lat: e.lat, lon: e.lon } : e.center
    const name = (e.tags?.['name:en'] || e.tags?.name || '').trim().slice(0, 80)
    if (!f || !at || !name) return []
    return [{ id: e.id, kind: f.kind.id, name: f.kind.own ? name : f.kind.what, lat: at.lat, lon: at.lon, fame: f.fame }]
  }).sort((a, b) => b.fame - a.fame || a.id - b.id)
}

// ---------- the Bureau ----------
/** How large the building is, in feet: to the sides, and from the front to the back. */
export const [WIDE, DEEP] = [44, 30]
/** And how much room it wants around it. */
const ROOM = 5
const VERGE = 11 // between the street and its front: grass, the sidewalk, and a few feet to stand on
const FARTHEST = 1500
/** Its outline on the ground, a little larger if asked. */
export const bureauOn = (s: Spot, more = 0): Point[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => turned(s.x, s.z, s.turn, [u * (WIDE / 2 + more), v * (DEEP / 2 + more)]))
/**
 * Where it goes: beside a street, facing it, as close to a spot as there is room for it. taken: what else is in the way.
 * Null where there is no room, and a tile farther may have some.
 */
export function siteBureau(map: Pick<MapTile, 'buildings' | 'roads' | 'areas'>, near: Point, taken: Point[][] = [], here: (p: Point) => boolean = () => true): Spot | null {
  const wet = map.areas.filter((a) => a.kind === 'water' || a.kind === 'pool' || a.kind === 'court').map((a) => a.outline)
  const homes = map.buildings.filter((b) => b.kind === 'house').map((b) => middle(b.outline))
  const spots: (Spot & { far: number })[] = []
  for (const r of map.roads) {
    if (r.kind === 'walk' || r.over) continue
    r.line.forEach(([bx, bz], i) => {
      if (!i) return
      const [ax, az] = r.line[i - 1]
      const long = Math.hypot(bx - ax, bz - az)
      if (long < 1) return
      const [dx, dz] = [(bx - ax) / long, (bz - az) / long]
      const off = r.width / 2 + VERGE + DEEP / 2
      for (let d = Math.min(9, long / 2); d < long; d += 18) for (const side of [-1, 1]) {
        const [x, z] = [ax + dx * d - dz * side * off, az + dz * d + dx * side * off]
        // its front looks back at the street
        const turn = (Math.atan2(-dz * side, -dx * side) * 180) / Math.PI
        const far = Math.hypot(x - near[0], z - near[1])
        if (far > FARTHEST || !here([x, z])) continue
        // not in anybody's front yard, if there is another way
        const yard = homes.some(([u, v]) => Math.hypot(u - x, v - z) < 75) ? 500 : 0
        spots.push({ x, z, turn, far: far + yard })
      }
    })
  }
  const roads = map.roads.filter((r) => !r.over)
  const free = (s: Spot) => {
    const q = bureauOn(s, ROOM)
    if ([...map.buildings.map((b) => b.outline), ...wet, ...taken].some((o) => close(q, o, 0))) return false
    // no street or path through it
    return !roads.some((r) => r.line.some((b, i) => {
      if (!i) return false
      const a = r.line[i - 1]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const more = r.width / 2
      for (let d = 0; d <= long; d += 4) {
        const [u, v] = turned(0, 0, -s.turn, [a[0] + ((b[0] - a[0]) * d) / (long || 1) - s.x, a[1] + ((b[1] - a[1]) * d) / (long || 1) - s.z])
        if (Math.abs(u) < WIDE / 2 + ROOM + more && Math.abs(v) < DEEP / 2 + ROOM + more) return true
      }
      return false
    }))
  }
  const found = spots.sort((a, b) => a.far - b.far || a.x - b.x || a.z - b.z).find(free)
  return found ? { x: round(found.x), z: round(found.z), turn: round(found.turn) } : null
}
const round = (n: number) => Math.round(n * 10) / 10

// ---------- ground that is everybody's ----------
/** Why a lot can't be had. */
export type Public = 'park' | 'school' | 'worship' | 'hospital' | 'cemetery' | 'civic' | 'station' | 'landmark' | 'bureau'
export const PUBLIC: Record<Public, string> = {
  park: 'A park', school: 'A school', worship: 'A place of worship', hospital: 'A hospital', cemetery: 'A cemetery', civic: 'A public building', station: 'A station', landmark: 'A landmark', bureau: 'The Visitors’ Bureau',
}
/** What the spare map calls such a place, by the class of its area or its dot. */
export const COMMON: Record<string, Public> = {
  school: 'school', college: 'school', university: 'school', kindergarten: 'school', education: 'school', hospital: 'hospital', cemetery: 'cemetery', place_of_worship: 'worship', park: 'park', public_park: 'park',
  playground: 'park', town_hall: 'civic', library: 'civic', fire_station: 'civic', police: 'civic', museum: 'civic', railway: 'station', stadium: 'civic', zoo: 'park', military: 'civic',
}
export type Common = { why: Public; /** One spot, or an outline. */ at: Point[] }
/**
 * Whether a lot is public ground: it lies in some, or somebody marked a spot on it. A dot alone counts only where nobody lives, since
 * a park has its dot in the middle, but some of them end up on the house across the street.
 */
export function isPublic(outline: Point[], all: Common[], lived: boolean): Public | null {
  const m = middle(outline)
  for (const c of all) if (c.at.length > 2 ? inside(c.at, ...m) : !lived && inside(outline, ...c.at[0])) return c.why
  return null
}
