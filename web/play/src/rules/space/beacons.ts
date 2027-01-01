/** What is marked for whoever flies: the places of a globe from above, and the famous things of the earth from the air. Few, and only what is worth the way. */
import { toPlan } from '../base/geo'
import { LANDMARKS } from '../earth/landmarks'
import type { Outpost } from './outposts'
import { body, type BodyId, onGlobe, SITES, type V3 } from './planets'
import type { Point } from '../home/plan'

/** own: somewhere one has built. town: somebody lives there. The rest is a spot with something to see. */
export type Beacon = { id: string; name: string; on: BodyId; lat: number; lon: number; kind: 'own' | 'town' | 'spot' }
/** Everything on a globe that has a mark. who: whose outposts are one's own. */
export function beaconsOf(on: BodyId, posts: Pick<Outpost, 'site' | 'on' | 'lat' | 'lon' | 'name' | 'who'>[], who?: string, /** Whether they know that there is anybody out there. Until then nobody points at what somebody has left. */ told = true): Beacon[] {
  // the sun has a sign of its own, and there is one place on it
  if (on === 'sun') return []
  if (on === 'earth') return LANDMARKS.map(({ id, name, lat, lon }) => ({ id, name, on, lat, lon, kind: 'spot' }))
  const own = posts.filter((o) => o.on === on && who && o.who === who)
  const known = SITES.filter((s) => s.on === on && (told || s.id !== 'oldmars'))
  return [
    ...own.map(({ site, name, lat, lon }): Beacon => ({ id: site, name, on, lat, lon, kind: 'own' })),
    ...known.filter((s) => !own.some((o) => o.site === s.id)).map(({ id, name, lat, lon, town }): Beacon => ({ id, name, on, lat, lon, kind: town ? 'town' : 'spot' })),
  ]
}
/** Whether a spot on a globe is on the side that somebody sees. n: the way to the spot, a unit long; from: where they are, in radii from the middle. */
export const faces = (n: V3, from: V3) => n[0] * from[0] + n[1] * from[1] + n[2] * from[2] > 1.002
/** From how many radii off the marks of a globe show. */
export const SHOWS = 14
/** Whether it is close enough to be told where things are on it. */
export const marked = (on: BodyId, far: number) => { const b = body(on); return !!b.gravity && far < b.radius * SHOWS }

const MILE = 5280
/** The famous things around a spot on the earth, the closest first, and how far off each is in feet to the east and to the south. */
export function famousAround(at: { lat: number; lon: number }, miles = 60, most = 2): { name: string; way: Point }[] {
  return LANDMARKS.map(({ name, lat, lon }) => ({ name, way: toPlan({ ...at, turn: 0 }, { lat, lon }), far: 0 }))
    .map((l) => ({ ...l, far: Math.hypot(...l.way) }))
    .filter((l) => l.far < miles * MILE)
    .sort((a, b) => a.far - b.far)
    .slice(0, most)
    .map(({ name, way }) => ({ name, way }))
}
export const spotOn = (b: Pick<Beacon, 'lat' | 'lon'>) => onGlobe(b.lat, b.lon)
