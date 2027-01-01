/**
 * What a street looks like, by where on earth it is. A box is [south, north, west, east] in degrees, and the first one that has the place
 * in it counts. They are rough on purpose: a border town may look like its neighbors. Where no box is, a town has the plain look.
 *
 * To add a look: a line in LOOKS here, how it builds in STYLES (styles.ts), and what it cooks in LOCAL (brands.ts). Then `make content`.
 */
export type Box = [south: number, north: number, west: number, east: number]
export const LOOKS = ['newyork', 'american', 'dutch', 'london', 'rome', 'central', 'paris', 'south', 'tokyo'] as const
export type Look = (typeof LOOKS)[number]
export const REGIONS: [look: Look, boxes: Box[]][] = [
  // the old middles of the cities on the east coast, and that of Chicago
  ['newyork', [[40.55, 40.92, -74.06, -73.7], [40.7, 40.77, -74.09, -74.02], [42.33, 42.39, -71.12, -71.03], [39.93, 39.98, -75.2, -75.13], [41.85, 41.95, -87.7, -87.6]]],
  ['american', [[31.3, 49.5, -125, -66.5], [25.8, 31.3, -99.6, -79.8], [24.4, 25.8, -83, -79.8], [28.9, 31.3, -104.5, -99.6], [42, 72, -170, -52], [18.8, 22.4, -160.5, -154.7]]],
  ['dutch', [[51.3, 51.95, 3.3, 6.1], [51.95, 53.6, 4, 7], [50.7, 51.3, 5.6, 6.05], [50.75, 51.5, 2.6, 5.6]]],
  ['london', [[51.2, 61, -11, 1.8], [49.9, 51.2, -6.6, 1.42]]],
  ['rome', [[43.75, 46.6, 7.5, 13.8], [41.2, 43.75, 9.8, 14.6], [37.8, 41.9, 12.4, 18.6], [38.8, 41.3, 8, 9.9], [36.5, 38.4, 12.3, 15.7]]],
  ['central', [[49.1, 55.5, 6.3, 24], [47.3, 49.1, 8.2, 23], [45.8, 47.9, 6.8, 17], [54.5, 71.5, 4, 31]]],
  ['paris', [[42.3, 51.1, -5.2, 8.2], [41.3, 43.1, 8.5, 9.8]]],
  ['south', [[35, 43.9, -10, 4.4], [34, 46, 13.4, 30], [-56, 32.7, -118, -34]]],
  ['tokyo', [[30, 40, 129.4, 142.5], [40, 46, 139, 146.5], [24, 30, 122.9, 131]]],
]
/** The look of a place, or nothing where it is the plain one. The server does the same: LookAt in internal/land/whose.go. */
export function lookAt(lat: number, lon: number): Look | '' {
  for (const [look, boxes] of REGIONS) if (boxes.some(([s, n, w, e]) => lat >= s && lat < n && lon >= w && lon < e)) return look
  return ''
}
