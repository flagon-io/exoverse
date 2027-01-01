/** What color the land has, by where it is and how high: the same on the globe as on the map one sees when flying over it. */
export type Rgb = [number, number, number]
const rgb = (s: string): Rgb => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as Rgb
export const EARTH = { deep: rgb('#1c5fa8'), sea: rgb('#2c86c9'), shelf: rgb('#49b3dc'), shore: rgb('#e9d9a0'), green: rgb('#7cc142'), forest: rgb('#4a9a3c'), dry: rgb('#c9bf5a'), sand: rgb('#ecc873'), rock: rgb('#a98a68'), snow: rgb('#fbfdff') }
// the great deserts, by where they are: middle, and how far they go to each side
const DESERTS = [[22, 8, 9, 28], [23, 46, 9, 13], [30, 58, 7, 9], [41, 100, 5, 16], [39, 60, 5, 10], [-25, 132, 8, 15], [-23, 21, 6, 6], [-24, -69, 9, 2.4], [34, -113, 6, 6], [37.2, -111, 3.4, 4], [27, 71, 4, 5], [38, 84, 3, 8]]
export type Air = { lat: number; cold: number; desert: number; ice: boolean }
/** How cold and dry it is there at the height of the sea. */
export function air(lat: number, lon: number): Air {
  // edges of the colors waver, or they would look like they were cut with a ruler
  const waver = Math.sin(lon * 0.9 + Math.sin(lat * 0.7) * 2) * 2.4 + Math.sin(lat * 1.7 + lon * 0.35) * 1.8
  let desert = Infinity
  for (const [a, b, r, q] of DESERTS) desert = Math.min(desert, ((lat - a) / r) ** 2 + ((lon - b) / q) ** 2)
  // and in small, as valleys and rain have it
  const fine = Math.sin(lon * 7.3 + Math.sin(lat * 5.1) * 1.7) * Math.sin(lat * 6.1 + Math.sin(lon * 4.3)) + 0.5 * Math.sin(lon * 19 + lat * 7) * Math.sin(lat * 23 - lon * 5)
  return { lat, cold: Math.abs(lat) + waver + fine * 1.6, desert: desert + waver * 0.07 + fine * 0.14, ice: lat < -62 || (lat > 60 && lon > -57 && lon < -20 && !(lat < 68 && lon > -25)) }
}
const ramp = (n: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (n - a) / (b - a))); return k * k * (3 - 2 * k) }
const mix = (a: Rgb, b: Rgb, k: number): Rgb => (k <= 0 ? a : k >= 1 ? b : [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k])
/** The color of land some meters up. */
export function landColor({ lat, cold, desert, ice }: Air, m: number): Rgb {
  const chill = cold + Math.max(0, m) / 160
  if (ice || chill > 76 || m > 4200) return EARTH.snow
  const wet = mix(EARTH.green, EARTH.forest, Math.max(ramp(chill, 47, 57), 1 - ramp(Math.abs(lat), 8, 14)))
  const low = mix(mix(EARTH.sand, EARTH.dry, ramp(desert, 0.7, 1.35)), wet, ramp(desert, 1.3, 2.3))
  // bare rock towards the tops
  return mix(low, EARTH.rock, ramp(m, 1900, 2700) * ramp(desert, 0.6, 1.4) * 0.85)
}
/** Where it is steep nothing holds on to the rock. slope: how far it climbs over the same length. */
export const bare = (slope: number) => ramp(slope, 0.6, 0.8)
const [GRANITE, SANDSTONE, OCHRE, CHALK] = [rgb('#b5aba3'), rgb('#cf8358'), rgb('#cfa070'), rgb('#efebe0')]
// where the rock is red or yellow: canyon country, the outback, the Sahara and Arabia, Petra to Sinai; and white on both sides of the Channel
const REDS: [lat: number, lon: number, r: number, q: number, color: Rgb][] = [[50.9, 0.5, 0.6, 2.4, CHALK], [49.8, 0.7, 0.6, 1.2, CHALK], [37, -111, 3.4, 4.6, SANDSTONE], [-24, 131, 9, 12, SANDSTONE], [23, 10, 10, 26, OCHRE], [25, 45, 10, 12, OCHRE], [30, 35.3, 2, 2, SANDSTONE], [-24, 17, 5, 4, SANDSTONE]]
/** The color of the bare rock of a country. */
export function stoneAt(lat: number, lon: number): Rgb {
  for (const [a, b, r, q, color] of REDS) {
    const d = ((lat - a) / r) ** 2 + ((lon - b) / q) ** 2
    if (d < 1) return mix(color, GRANITE, ramp(d, 0.7, 1))
  }
  return GRANITE
}
export const seaColor = (m: number): Rgb => (m > -160 ? EARTH.shelf : m > -3900 ? EARTH.sea : EARTH.deep)
