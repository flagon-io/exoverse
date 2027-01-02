/**
 * The sun, the planets and the moon where they really are at some moment, good to a fraction of a degree: near enough to find
 * them in the sky. Kilometers; x is where the sun stands at the start of spring, y is north of the earth's orbit.
 */
import { bureauOf } from '../places/bureau'
import { regionOf } from '../places/capitol'
import { capitolNamed } from '@/rules/earth/states'
import { aloft, behindUs, CRAFT, type CraftId, halfway, type Leaving, type Track } from './orbiters'
import { BEYOND, type FarId } from './beyond'
import { HEART } from './galaxy'
import { bodyIdOf, HOMES } from '../lore/homes'
import { isMade, madeBody, type MadeId, type World } from './systems'
import { VISITED } from '../universes/works'

export type V3 = [x: number, y: number, z: number]
export type BodyId = 'sun' | 'mercury' | 'venus' | 'earth' | 'moon' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto' | 'hole' | 'lost' | 'stopover' | 'adrift' | 'under' | 'below' | 'eighty' | 'ward' | 'capitol' | 'bureau' | 'sameroom' | 'river' | FarId | CraftId | MadeId
export type Body = {
  id: BodyId
  name: string
  say: string
  radius: number
  /** How far its axis leans, in degrees, and the hours it takes to turn once; backwards when less than nothing. */
  tilt: number
  day: number
  /** What things weigh there, where 1 is at home. None where there is nothing to stand on. */
  gravity?: number
  rings?: [from: number, to: number]
  /** Nothing but clouds, down to where nobody has been: how flat it is, for how fast it turns. */
  gas?: number
  /** One that shines, and in what color. */
  star?: string
  /** Something to fly through: a cloud, or a whole galaxy. Nobody can stand on it, and it is in nobody's way. */
  mist?: boolean
  /** A black hole. */
  dark?: boolean
  /** Where it is, in kilometers from the sun, if it stays there for as long as anybody looks. */
  at?: V3
  /** What it goes around, how far from it, and in how many days. */
  round?: { id: BodyId; km: number; days: number; /** How that way lies, where it is around the earth: see orbiters.ts. */ track?: Track; /** Or how it leaves for good. */ leaving?: Leaving }
  /** Something that was built. Nobody stands on it, and nothing is measured from it. */
  craft?: boolean
  /** Its name only shows from this close, in kilometers. */
  shy?: number
  /** What color the dark is there: a place in another universe. */
  sky?: string
  /** A pocket: a place that is not out there at all. No ship gets to it, no map has it, and there is only one way in and out. */
  pocket?: boolean
  /** Where one gets back to from in there, when that isn't home: next to something in space, or into another place. */
  out?: { space: BodyId; site?: string }
  /** Without a ground of its own: all there is to stand on was built. */
  hollow?: true
  /** How far down one still is somewhere, where that is further than off the edge of a floor. */
  low?: number
  /** It lies under one's own yard: indoors, and the way out of it is the ladder home. */
  under?: true
  /** One place for everybody, and not one for each: whoever is in there sees the others. */
  shared?: true
  /** Something in space that one can dock at, and the place one comes into there. */
  port?: string
  /** How it looks, where that was made up: see systems.ts. */
  world?: World
  /** A universe that is still being built: see works.ts. */
  works?: true
}
export const BODIES: Body[] = [
  { id: 'sun', name: 'The Sun', say: 'Bring sunscreen. There is a dark spot on it, and somebody lives there', radius: 695_700, tilt: 7.25, day: 609, gravity: 1, star: '#ffd84a', at: [0, 0, 0] },
  { id: 'mercury', name: 'Mercury', say: 'All craters, no air', radius: 2440, tilt: 0.03, day: 1407.6, gravity: 0.38 },
  { id: 'venus', name: 'Venus', say: 'Yellow clouds of acid. Lovely', radius: 6052, tilt: 177.4, day: 5832, gravity: 0.91 },
  { id: 'earth', name: 'Earth', say: 'Home', radius: 6371, tilt: 23.44, day: 23.9345, gravity: 1 },
  { id: 'moon', name: 'The Moon', say: 'One small step', radius: 1737, tilt: 1.54, day: 655.7, gravity: 0.165 },
  { id: 'mars', name: 'Mars', say: 'Red, dusty and full of robots', radius: 3390, tilt: 25.19, day: 24.6229, gravity: 0.38 },
  { id: 'jupiter', name: 'Jupiter', say: 'Nothing to stand on, all the way down', radius: 69_911, tilt: 3.13, day: 9.925, gas: 0.935 },
  { id: 'saturn', name: 'Saturn', say: 'The one with the rings', radius: 58_232, tilt: 26.73, day: 10.656, rings: [1.24, 2.27], gas: 0.902 },
  { id: 'uranus', name: 'Uranus', say: 'Go on, say it', radius: 25_362, tilt: 97.77, day: -17.24, rings: [1.96, 2.01], gas: 0.977 },
  { id: 'neptune', name: 'Neptune', say: 'Blue, and very windy', radius: 24_622, tilt: 28.32, day: 16.11, gas: 0.983 },
  { id: 'pluto', name: 'Pluto', say: 'Still a planet to some of us', radius: 1188, tilt: 122.5, day: -153.3, gravity: 0.063 },
  { id: 'hole', name: 'Sagittarius A*', say: 'Four million suns, and not one of them shines', radius: 12_690_000, tilt: 0, day: 24, dark: true, at: HEART },
  ...BEYOND,
  ...CRAFT,
]
/** What only a door leads to that one has drawn oneself: found by name, and in none of the lists. */
export const POCKET_BODIES: Body[] = [
  { id: 'lost', name: 'The Lost and Found', say: 'Everything ends up here that was ever lost', radius: 1, tilt: 0, day: 24, gravity: 1, sky: '#22313a', pocket: true, at: [0, 0, 0] },
  // the inside of what one docks at. The outside of it is in orbiters.ts
  { id: 'stopover', name: 'The Layover', say: 'Open since before there were people', radius: 1, tilt: 0, day: 24, gravity: 0.8, sky: '#0b0a1a', pocket: true, shared: true, out: { space: 'layover' }, at: [0, 0, 0] },
  { id: 'adrift', name: 'The Long Weekend', say: 'A cruise ship. The trip took longer than planned', radius: 1, tilt: 0, day: 24, gravity: 0.8, sky: '#0b0a1a', pocket: true, out: { space: 'stopover', site: 'layover' }, at: [0, 0, 0] },
  { id: 'under', name: 'The lab', say: 'Under your hatch, and not under your house', radius: 1, tilt: 0, day: 24, gravity: 1, sky: '#0d1512', pocket: true, under: true, at: [0, 0, 0] },
  // where red goes
  { id: 'below', name: 'Downstairs', say: 'It is as bad as they say, and then it has a reception', radius: 1, tilt: 0, day: 24, gravity: 1, sky: '#2b0a12', pocket: true, hollow: true, low: -700, at: [0, 0, 0] },
  // where the black one does, and nobody is in favor of it
  { id: 'eighty', name: 'Rome, in the year 80', say: 'We don’t do black', radius: 1, tilt: 0, day: 24, gravity: 1, sky: '#a9d8ec', pocket: true, hollow: true, low: -50, at: [0, 0, 0] },
  // nobody goes there: one is brought in
  { id: 'ward', name: 'The Ward', say: 'A bed for every door there is', radius: 1, tilt: 0, day: 24, gravity: 1, sky: '#7683b6', pocket: true, hollow: true, at: [0, 0, 0] },
  // one for each state and country, by the name of its site: rules/places/capitol.ts
  { id: 'capitol', name: 'The capitol', say: 'Every closet leads here', radius: 1, tilt: 0, day: 24, gravity: 1, sky: '#2b2a33', pocket: true, hollow: true, shared: true, at: [0, 0, 0] },
  // the hall in Antarctica, on the last evening: rules/story/sameroom.ts
  { id: 'sameroom', name: 'The same room', say: 'More chairs this time', radius: 1, tilt: 0, day: 24, gravity: 1, sky: '#131a3a', pocket: true, hollow: true, at: [0, 0, 0] },
  // where she said she came from, and was only brought up: rules/story/encore.ts
  { id: 'river', name: 'By the river', say: 'The last house used to be an inn', radius: 1, tilt: 0, day: 24, gravity: 1, sky: '#4a4a86', pocket: true, at: [0, 0, 0] },
  // one under each gas station, by its number: rules/places/bureau.ts
  { id: 'bureau', name: 'A Visitors’ Bureau', say: 'Behind the door that says STAFF ONLY, and down the stairs', radius: 1, tilt: 0, day: 24, gravity: 1, sky: '#241f2b', pocket: true, hollow: true, shared: true, at: [0, 0, 0] },
]
/** The star that something has its light from, if there is one. */
export function starOf(id: BodyId): BodyId | null {
  const b = body(id)
  return b.star ? id : b.round ? starOf(b.round.id) : ORBITS[id] || id === 'moon' ? 'sun' : null
}
const BY = new Map([...BODIES, ...POCKET_BODIES].map((b) => [b.id, b]))
/** Anything there is, known or made up; nothing for an id that isn't one. */
export const bodyNamed = (id: string): Body | undefined => BY.get(id as BodyId) ?? madeBody(id)
export const body = (id: BodyId) => bodyNamed(id)!
/**
 * How much of a place is true. seen: somebody or something was close enough to take its picture. measured: it is there, as large and as
 * far off as said, but its ground is our idea of it. made: nobody knows of anything there, and all of it is ours.
 */
export type Sure = 'seen' | 'measured' | 'made'
const OURS = new Set<string>(['twindunes', 'thursday', 'diner', 'teapot', 'layover'])
export const sure = (b: Body): Sure => (b.world || b.sky || isMade(b.id) || OURS.has(b.id) ? 'made' : BEYOND.includes(b) && !b.mist ? 'measured' : 'seen')
/** What one is told about it: nothing where it is simply so. */
export const SURE: Record<Sure, string> = {
  seen: '',
  measured: 'Really out there. Nobody has seen its ground, so this is our guess',
  made: 'Nobody knows what is out here. This is one way it could be',
}
const AU = 149_597_870.7
const RAD = Math.PI / 180
/** The orbits at the start of the year 2000, and how fast each goes around: size, how oval, how it leans, where it is, its closest spot, and where it crosses ours. */
const ORBITS: Partial<Record<BodyId, [a: number, e: number, i: number, l: number, peri: number, node: number, perDay: number]>> = {
  mercury: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 4.09233445],
  venus: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 1.60213034],
  earth: [1.00000261, 0.01671123, 0, 100.46457166, 102.93768193, 0, 0.98560911],
  mars: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.52402068],
  jupiter: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, 0.08308676],
  saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, 0.03346063],
  uranus: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, 0.01172570],
  neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00598106],
  pluto: [39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684, 0.00397557],
}
/** Days since noon on the first of January 2000. */
export const daysAt = (ms: number) => ms / 86_400_000 - 10957.5
export const timeOf = (days: number) => (days + 10957.5) * 86_400_000
/** A spot on an orbit, by how far around it something would be if it always went at the same speed. */
function onOrbit([a, e, i, , peri, node]: NonNullable<(typeof ORBITS)['earth']>, mean: number): V3 {
  let far = mean
  for (let n = 0; n < 7; n++) far -= (far - e * Math.sin(far) - mean) / (1 - e * Math.cos(far))
  const [u, v] = [a * (Math.cos(far) - e), a * Math.sqrt(1 - e * e) * Math.sin(far)]
  const [w, o, k] = [(peri - node) * RAD, node * RAD, i * RAD]
  const [p, q] = [u * Math.cos(w) - v * Math.sin(w), u * Math.sin(w) + v * Math.cos(w)]
  const [x, y, z] = [p * Math.cos(o) - q * Math.cos(k) * Math.sin(o), p * Math.sin(o) + q * Math.cos(k) * Math.cos(o), q * Math.sin(k)]
  return [x * AU, z * AU, -y * AU]
}
/** Where something is, seen from the sun. zero: or from another spot. In another galaxy the sun is so far off that numbers can't tell a planet from its moon any more, so there everything is measured from the star it goes around. */
export function placeOf(id: BodyId, days: number, zero?: V3): V3 {
  const { at, round } = body(id)
  if (zero && !at && !round) { const p = placeOf(id, days); return [p[0] - zero[0], p[1] - zero[1], p[2] - zero[2]] }
  if (at) return zero ? [at[0] - zero[0], at[1] - zero[1], at[2] - zero[2]] : at
  if (round) {
    if (round.track || round.leaving || id === 'webb') {
      const c = placeOf(round.id, days, zero)
      const p = id !== 'webb' ? aloft(id as CraftId, round, days) : behindUs(placeOf('earth', days), round.km, round.days, days)
      return [c[0] + p[0], c[1] + p[1], c[2] + p[2]]
    }
    if (id === 'teapot') { const p = halfway(placeOf('earth', days), placeOf('mars', days)); return zero ? [p[0] - zero[0], p[1] - zero[1], p[2] - zero[2]] : p }
    const [c, a] = [placeOf(round.id, days, zero), ((days / round.days) % 1) * Math.PI * 2]
    return [c[0] + Math.cos(a) * round.km, c[1] + Math.sin(a) * round.km * 0.06, c[2] - Math.sin(a) * round.km]
  }
  if (id === 'moon') {
    const [l, m, f] = [218.316 + 13.176396 * days, 134.963 + 13.064993 * days, 93.272 + 13.22935 * days].map((v) => v * RAD)
    // the sun pulls at it too: how far it is ahead of the sun, and how far the earth is from its closest spot
    const [d, s] = [297.85 + 12.190749 * days, 357.529 + 0.985600 * days].map((v) => v * RAD)
    const lon = l + (6.289 * Math.sin(m) + 1.274 * Math.sin(2 * d - m) + 0.658 * Math.sin(2 * d) + 0.214 * Math.sin(2 * m) - 0.186 * Math.sin(s) - 0.114 * Math.sin(2 * f)) * RAD
    const lat = (5.128 * Math.sin(f) + 0.281 * Math.sin(m + f) + 0.278 * Math.sin(m - f) + 0.173 * Math.sin(2 * d - f)) * RAD
    const far = 385_001 - 20_905 * Math.cos(m) - 3699 * Math.cos(2 * d - m) - 2956 * Math.cos(2 * d)
    const [x, y, z] = placeOf('earth', days)
    return [x + Math.cos(lat) * Math.cos(lon) * far, y + Math.sin(lat) * far, z - Math.cos(lat) * Math.sin(lon) * far]
  }
  const o = ORBITS[id]!
  return onOrbit(o, ((o[3] - o[4] + o[6] * days) % 360) * RAD)
}
/** The whole way around, for drawing it. */
export function orbit(id: BodyId, n: number): V3[] {
  const o = ORBITS[id]
  return o ? Array.from({ length: n }, (_, i) => onOrbit(o, (i / n) * Math.PI * 2)) : []
}
/** How far something has turned about its axis, in radians. The earth shows the side to the sun that has day now. */
export function turnOf(b: Body, days: number) {
  if (b.id === 'earth') return ((280.46062 + 360.98564737 * days) % 360) * RAD
  // the moon always shows the same face, so it is turned to where the earth is
  if (b.id === 'moon') {
    const [e, m] = [placeOf('earth', days), placeOf('moon', days)]
    return Math.atan2(-(e[2] - m[2]), e[0] - m[0])
  }
  return ((days * 24) / b.day) * Math.PI * 2 % (Math.PI * 2)
}
/** A spot on a globe that stands upright, a unit from its middle, and the other way around. */
export const onGlobe = (lat: number, lon: number): V3 => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD)]
export const fromGlobe = ([x, y, z]: V3) => ({ lat: Math.asin(Math.max(-1, Math.min(1, y / Math.hypot(x, y, z)))) / RAD, lon: Math.atan2(-z, x) / RAD })

/** The way from a spot on the earth to something in the sky, a unit long, in the frame of an upright globe that has not turned: see onGlobe. */
export function wayTo(id: BodyId, days: number, lat: number, lon: number): V3 {
  const [e, p] = [placeOf('earth', days), placeOf(id, days)]
  const [x, y, z] = [p[0] - e[0], p[1] - e[1], p[2] - e[2]]
  // out of the lean of the axis, and then out of the turn of the day
  const [c, s] = [Math.cos(body('earth').tilt * RAD), Math.sin(body('earth').tilt * RAD)]
  const [v, w] = [y * c - z * s, z * c + y * s]
  const [ct, st] = [Math.cos(turnOf(body('earth'), days)), Math.sin(turnOf(body('earth'), days))]
  const own = onGlobe(lat, lon)
  const way = [x * ct - w * st, v, x * st + w * ct].map((n, i) => n - own[i] * body('earth').radius)
  const l = Math.hypot(...way)
  return way.map((n) => n / l) as V3
}
/** How high something stands over the horizon there, in degrees. */
export function heightOf(id: BodyId, days: number, lat: number, lon: number) {
  const [a, b] = [wayTo(id, days, lat, lon), onGlobe(lat, lon)]
  return Math.asin(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / RAD
}
/** How much of the moon is lit, from 0 to 1. */
export function moonlit(days: number) {
  const [e, m] = [placeOf('earth', days), placeOf('moon', days)]
  const a = m.map((v, i) => v - e[i])
  return (1 + (a[0] * m[0] + a[1] * m[1] + a[2] * m[2]) / Math.hypot(...a) / Math.hypot(...m)) / 2
}

/** Machines that somebody sent there and that still stand where they stopped: see relics.ts for how they look. */
export type Relic = 'venera' | 'viking' | 'pathfinder' | 'lunokhod'
/** Where people have stood on the moon, or robots on Mars, and other spots worth a landing. */
export type Site = { id: string; on: BodyId; name: string; say: string; lat: number; lon: number; /** What was left there. */ left?: ('lander' | 'flag' | 'rover' | 'golf' | 'robot' | Relic)[]; /** Somebody lives there already: see game/places/towns.ts. */ town?: true; /** The sun never comes up there. */ night?: true }
export const SITES: Site[] = [
  { id: 'apollo11', on: 'moon', name: 'Tranquility Base', say: 'Apollo 11, July 1969: the first footprints', lat: 0.674, lon: 23.473, left: ['lander', 'flag'] },
  { id: 'wreck', on: 'moon', name: 'Behind the ridge', say: 'One very long skid mark, and what has made it', lat: -4.2, lon: 27.1 },
  { id: 'apollo12', on: 'moon', name: 'Ocean of Storms', say: 'Apollo 12, November 1969', lat: -3.012, lon: -23.422, left: ['lander', 'flag'] },
  { id: 'apollo14', on: 'moon', name: 'Fra Mauro', say: 'Apollo 14, 1971: where someone played golf', lat: -3.645, lon: -17.471, left: ['lander', 'flag', 'golf'] },
  { id: 'apollo15', on: 'moon', name: 'Hadley Rille', say: 'Apollo 15, 1971: the first car', lat: 26.132, lon: 3.634, left: ['lander', 'flag', 'rover'] },
  { id: 'apollo16', on: 'moon', name: 'Descartes Highlands', say: 'Apollo 16, 1972', lat: -8.973, lon: 15.501, left: ['lander', 'flag', 'rover'] },
  { id: 'apollo17', on: 'moon', name: 'Taurus-Littrow', say: 'Apollo 17, December 1972: nobody since', lat: 20.191, lon: 30.772, left: ['lander', 'flag', 'rover'] },
  { id: 'jezero', on: 'mars', name: 'Jezero Crater', say: 'Where Perseverance looks for old life', lat: 18.445, lon: 77.451, left: ['robot'] },
  { id: 'gale', on: 'mars', name: 'Gale Crater', say: 'Curiosity has been here since 2012', lat: -4.59, lon: 137.44, left: ['robot'] },
  { id: 'meridiani', on: 'mars', name: 'Meridiani Planum', say: 'Where Opportunity came to rest', lat: -2.33, lon: -5.35, left: ['robot'] },
  { id: 'utopia', on: 'mars', name: 'Utopia Planitia', say: 'Zhurong sleeps here', lat: 25.07, lon: 109.93, left: ['robot'] },
  { id: 'viking1', on: 'mars', name: 'Chryse Planitia', say: 'Viking 1, 1976: the first pictures from the ground of Mars, and six years of weather reports', lat: 22.27, lon: -47.95, left: ['viking'] },
  { id: 'aresvallis', on: 'mars', name: 'Ares Vallis', say: 'Pathfinder, 1997. It bounced fifteen times, and let out the first little car on Mars', lat: 19.13, lon: -33.22, left: ['pathfinder'] },
  { id: 'lunokhod1', on: 'moon', name: 'Sea of Rains', say: 'Lunokhod 1, 1970: the first car on another world. Nobody was in it', lat: 38.315, lon: -35.008, left: ['lunokhod'] },
  { id: 'venera13', on: 'venus', name: 'Phoebe Regio', say: 'Venera 13, 1982. Built for half an hour in the oven, and it lasted two', lat: -7.5, lon: -56.5, left: ['venera'] },
  { id: 'vonkarman', on: 'moon', name: 'Von Kármán Crater', say: 'The far side, with Yutu-2 at work', lat: -45.46, lon: 177.6, left: ['robot'] },
  { id: 'mercury', on: 'mercury', name: 'Mercury', say: 'Hot side up', lat: 0, lon: 0, town: true },
  { id: 'venus', on: 'venus', name: 'Venus', say: '870 degrees, and that is the good news', lat: 0, lon: 0 },
  { id: 'pluto', on: 'pluto', name: 'Pluto', say: 'Ice as far as one can see', lat: 25, lon: 175, town: true },
  { id: 'tycho', on: 'moon', name: 'Tycho', say: 'The brightest crater there is, and a door that leads nowhere', lat: -43.3, lon: -11.2, town: true },
  { id: 'proximab', on: 'proximab', name: 'Proxima b', say: 'One side always has the sun, the other never', lat: 4, lon: 30, town: true },
  { id: 'farside', on: 'proximab', name: 'The side that is never lit', say: 'Four thousand miles of night, and a house in it', lat: 2, lon: -150, town: true, night: true },
  // where the bridge came down, once: see inns.ts
  { id: 'oldmars', on: 'mars', name: 'The old landing', say: 'Round steps that go up to nothing, and a light in a window', lat: -14.5, lon: -92, town: true },
  { id: 'trappiste', on: 'trappiste', name: 'TRAPPIST-1e', say: 'Its sisters pass by in the sky, larger than our moon', lat: 12, lon: 8, town: true },
  { id: 'dunes', on: 'twindunes', name: 'Twin Dunes', say: 'Two suns, two shadows, one tea house', lat: 6, lon: 20, town: true },
  { id: 'thursday', on: 'thursday', name: 'Next Thursday', say: 'The farewell is tonight. It was last night as well', lat: 9, lon: -14, town: true },
  { id: 'umbra', on: 'sun', name: 'Umbra', say: 'A walled town on a sunspot. It is only 6,300 degrees there', lat: 15, lon: 0, town: true },
  { id: 'laststop', on: 'diner', name: 'The Last Stop', say: 'Breakfast next to a black hole. Nobody has to hurry', lat: 10, lon: 0, town: true },
  { id: 'plaza', on: 'plaza', name: 'Zorbo Plaza', say: 'All of the universes shop here', lat: 8, lon: 12, town: true },
  { id: 'exo', on: 'exo', name: 'Allhours', say: 'It is always every hour here. Nothing closes', lat: 15, lon: 40, town: true },
  { id: 'sugarfall', on: 'candy', name: 'Sugarfall', say: 'Everything here is candy, the neighbors too', lat: 20, lon: -30, town: true },
  { id: 'draft', on: 'draft', name: 'The First Draft', say: 'Still has the pencil lines', lat: 0, lon: 0, town: true },
  // under construction: what is coming there is in works.ts
  ...VISITED.map(({ id, name, say }): Site => ({ id, on: id, name, say, lat: 0, lon: 0, town: true })),
  // where they come from, one place on each world
  ...HOMES.flatMap(({ id, spot }): Site[] => (spot ? [{ id, on: bodyIdOf(id)!, ...spot, town: true }] : [])),
]
/** Whether there is a roof over all of it. */
export const indoors = (id: BodyId) => { const b = body(id); return !!b.out || !!b.under }
/** Where one comes out in each of the pockets. */
export const POCKET_SITES: Site[] = [
  { id: 'ward', on: 'ward', name: 'The Ward', say: 'Nine hundred beds, and a door in each. Please keep warm', lat: 0, lon: 0, town: true },
  { id: 'sameroom', on: 'sameroom', name: 'The same room', say: 'The hall in Antarctica. Everybody has brought a chair', lat: 0, lon: 0, town: true },
  { id: 'river', on: 'river', name: 'By the river', say: 'The last house used to be an inn', lat: 0, lon: 0, town: true },
  { id: 'eighty', on: 'eighty', name: 'Rome, in the year 80', say: 'The morning it opened. Nobody is in favor of this', lat: 0, lon: 0, town: true },
  { id: 'downstairs', on: 'below', name: 'Downstairs', say: 'It smells of sulphur and toner. Please take a number', lat: 0, lon: 0, town: true },
  { id: 'lostfound', on: 'lost', name: 'The Lost and Found', say: 'Everything ends up here that was ever lost', lat: 0, lon: 0, town: true },
  { id: 'layover', on: 'stopover', name: 'The Layover', say: 'A rest stop around the moon. Coffee, repairs, no questions', lat: 0, lon: 0, town: true },
  { id: 'weekend', on: 'adrift', name: 'The Long Weekend', say: 'A cruise ship. Nobody ever got off', lat: 0, lon: 0, town: true },
  { id: 'lab', on: 'under', name: 'The lab', say: 'Yours, and much larger than the way in', lat: 0, lon: 0, town: true },
]
/** What there is to say about a spot without a name that somebody lives at after all. */
const LIVED_AT: Record<string, string> = { 'x25b 10 20': 'Somebody mows here. They are not in' }
/** Somewhere nobody ever gave a name to: a spot to a tenth of a degree, always the same ground. */
export function wild(on: BodyId, lat: number, lon: number): Site {
  const [a, b] = [lat, lon].map((n) => Math.round(n * 10) / 10 + 0)
  const c = b === -180 ? 180 : b
  const id = `${on} ${a} ${c}`
  return { id, on, name: body(on).name, say: LIVED_AT[id] ?? `${Math.abs(a)}° ${a < 0 ? 'south' : 'north'}, ${Math.abs(c)}° ${c < 0 ? 'west' : 'east'}. It has no name yet`, lat: a, lon: c }
}
/** How far down one can go into the clouds of a planet that has nothing else, as a part of its radius. */
export const DEEPEST = 0.985
/** What weighs on whoever is so many kilometers under the tops of the clouds, where 1 is a day at the beach: gas gets thicker and hotter by its own weight. */
export const pressure = (down: number) => (1 + Math.max(0, down) / 95) ** 3.5
/** How much slower time goes for whoever hovers at that many radii of a black hole, next to somebody far away. */
export const slowed = (radii: number) => 1 / Math.sqrt(Math.max(1e-6, 1 - 1 / Math.max(1.000001, radii)))
/** Kilometers between two spots on a body. */
export function between(on: BodyId, a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const [p, q] = [onGlobe(a.lat, a.lon), onGlobe(b.lat, b.lon)]
  return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) * body(on).radius
}
const FAMOUS = 90 // kilometers around a known place that belong to it
/** The place one comes down at: a known one if that is close, or else the wild. */
export function siteAt(on: BodyId, lat: number, lon: number): Site {
  const near = SITES.filter((s) => s.on === on).map((s) => ({ s, far: between(on, s, { lat, lon }) })).sort((a, b) => a.far - b.far)[0]
  // there is one spot on a star where one can stand, and every way down ends there
  return near && (near.far < FAMOUS || body(on).star || body(on).works) ? near.s : wild(on, lat, lon)
}
/** A place by its name on the map, a wild one as well. */
export function siteNamed(id: string | undefined): Site | null {
  const known = [...SITES, ...POCKET_SITES].find((s) => s.id === id)
  if (known || !id) return known ?? null
  const region = regionOf(id)
  if (region) return { id, on: 'capitol', name: capitolNamed(region), say: 'Upstairs they vote. Downstairs is the counter', lat: 0, lon: 0, town: true }
  if (bureauOf(id)) return { id, on: 'bureau', name: 'The Visitors’ Bureau', say: 'Nobody has ever seen a visitor', lat: 0, lon: 0, town: true }
  const [on, lat, lon] = id.split(' ')
  const b = bodyNamed(on)
  return b?.gravity && b.id !== 'earth' && !b.star && !b.pocket && Number.isFinite(+lat) && Number.isFinite(+lon) && lon !== undefined ? wild(b.id, +lat, +lon) : null
}
/** How high the earth stands over the horizon at a spot on the moon, and which way it is, clockwise from north; in radians. */
export function earthrise({ lat, lon }: { lat: number; lon: number }) {
  const [p, l] = [lat * RAD, lon * RAD]
  const up = Math.asin(Math.cos(p) * Math.cos(l))
  return { up, way: Math.atan2(-Math.sin(l), -Math.sin(p) * Math.cos(l)) }
}
