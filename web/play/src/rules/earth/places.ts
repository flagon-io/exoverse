/** The ground nobody can own: parks, schools, landmarks, and every gas station, as there is a Visitors' Bureau under it. It comes out of open map data. */
import { inside } from '../home/house'
import type { Point } from '../home/plan'
import { middle } from './tile'

/** Why a lot can't be had. */
export type Public = 'park' | 'school' | 'worship' | 'hospital' | 'cemetery' | 'civic' | 'station' | 'landmark' | 'fuel'
export const PUBLIC: Record<Public, string> = {
  park: 'A park', school: 'A school', worship: 'A place of worship', hospital: 'A hospital', cemetery: 'A cemetery', civic: 'A public building', station: 'A station', landmark: 'A landmark', fuel: 'A gas station',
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
