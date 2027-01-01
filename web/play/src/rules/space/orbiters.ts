/**
 * What people have put up there: the stations, the telescopes and the swarms around the earth, and the few things that left for good.
 * They are where they really are. What flies around the earth is measured by radar all day long, and the server fetches those numbers
 * (server/orbits.ts); without them everything still has its real height and lean, and only where along it it is is made up. What is on
 * its way out of here has nothing left that could change its mind, so where it goes stands below for good, from NASA's own tables.
 * And two things that nobody admits to having put anywhere.
 */
import type { Body, V3 } from './planets'

export type DeepId = 'voyager1' | 'voyager2' | 'pioneer10' | 'pioneer11' | 'newhorizons' | 'parker' | 'juno' | 'roadster'
export type CraftId = DeepId | 'iss' | 'tiangong' | 'hubble' | 'chandra' | 'webb' | 'gps' | 'starlink' | 'teapot' | 'layover'
/** One's way around something: how it leans to the equator, where it crosses that, and how far along one was when this century began, all in degrees; and how oval it is. */
export type Track = { lean: number; node: number; from: number; oval?: number; /** Where on it one is closest, from where it crosses the equator. */ low?: number; /** Leans to the way of the earth around the sun, and not to its equator. */ flat?: true }
/** Somewhere on a certain day, and how fast it goes on from there: kilometers, and kilometers a second. */
export type Leaving = { day: number; at: V3; pace: V3 }
/** What radar says of something around the earth: on which day, how many times a day it goes around, how oval, and then in degrees its lean, where it crosses the equator, where it is lowest and how far it was from there; and how much faster it gets, in rounds a day for each day. */
export type Elements = [day: number, rounds: number, oval: number, lean: number, node: number, low: number, mean: number, faster: number]
const RAD = Math.PI / 180
const EARTH = 6371
const TILT = 23.44 * RAD
const AU = 149_597_870.7
/** Kilometers from the middle of the earth, by how high something flies. */
const over = (km: number) => EARTH + km
const minutes = (n: number) => n / 1440
/** The day these were looked up, 27 December 2026, at JPL's Horizons. */
const THEN = 9856.5
/** Their tables have the pole of our way around the sun up on z, and here that is y. */
const table = (day: number, [x, y, z]: V3, [u, v, w]: V3): Leaving => ({ day, at: [x, z, -y], pace: [u, w, -v] })
const FAR = 600_000_000
const DEEP: (Body & { id: DeepId })[] = [
  { id: 'voyager1', name: 'Voyager 1', say: 'The farthest anything of ours has ever been. Left in 1977 with a golden record: greetings in 55 languages, a kiss, and Chuck Berry', radius: 0.009, tilt: 0, day: 24, craft: true, shy: FAR, round: { id: 'sun', km: 170.7 * AU, days: 0, leaving: table(THEN, [-4.827075334e9, -2.0570982395e10, 1.4883377627e10], [-2.0688565, -13.611446, 9.8310981]) } },
  { id: 'voyager2', name: 'Voyager 2', say: 'The only one that ever stopped by Uranus and Neptune. It has the same record along, in case the other one is lost', radius: 0.009, tilt: 0, day: 24, craft: true, shy: FAR, round: { id: 'sun', km: 144.8 * AU, days: 0, leaving: table(THEN, [5.999096104e9, -1.5847450304e10, -1.3504485661e10], [4.2035645, -9.3400986, -11.3154812]) } },
  { id: 'pioneer10', name: 'Pioneer 10', say: 'First past Jupiter. It last called home in 2003, and carries a drawing of us and how to find us', radius: 0.006, tilt: 0, day: 24, craft: true, shy: FAR, round: { id: 'sun', km: 142.5 * AU, days: 0, leaving: table(THEN, [3.610203831e9, 2.0983868240e10, 1.110422912e9], [1.227312, 11.7671596, 0.602907]) } },
  { id: 'pioneer11', name: 'Pioneer 11', say: 'First at Saturn, in 1979. Quiet since 1995, and still going', radius: 0.006, tilt: 0, day: 24, craft: true, shy: FAR, round: { id: 'sun', km: 118.5 * AU, days: 0, leaving: table(THEN, [4.38170246e9, -1.6646611298e10, 4.241303603e9], [4.0374191, -10.0942755, 2.4306009]) } },
  { id: 'newhorizons', name: 'New Horizons', say: 'Nine years to Pluto, and a few hours there. It found a heart on it', radius: 0.0035, tilt: 0, day: 24, craft: true, shy: FAR, round: { id: 'sun', km: 66.4 * AU, days: 0, leaving: table(THEN, [3.158579968e9, -9.410183137e9, 3.46350141e8], [5.3052703, -12.4810365, 0.4911475]) } },
  { id: 'parker', name: 'Parker Solar Probe', say: 'The fastest thing anybody ever built: 430,000 miles an hour, right through the outer sun, behind four inches of shield', radius: 0.003, tilt: 0, day: 24, craft: true, shy: 30_000_000, round: { id: 'sun', km: 58_108_843, days: 7_639_895.1234 / 86_400, track: { lean: 3.39109, node: 76.4813, from: 101.6532 - (THEN * 86_400 / 7_639_895.1234 % 1) * 360, oval: 0.8820261, low: 68.64146, flat: true } } },
  { id: 'juno', name: 'Juno', say: 'Three wings of solar cells at Jupiter, where the sun is 25 times weaker. Three little toy figures are on board, for real', radius: 0.011, tilt: 0, day: 24, craft: true, shy: 30_000_000, round: { id: 'jupiter', km: 2_946_315, days: 2_823_146.3496 / 86_400, track: { lean: 100.27188, node: 293.79976, from: 117.88488 - (THEN * 86_400 / 2_823_146.3496 % 1) * 360, oval: 0.9726799, low: 101.8841, flat: true } } },
  { id: 'roadster', name: 'Somebody’s car', say: 'A red convertible with a dummy at the wheel, sent up in 2018 to try out a rocket. Millions of miles on it, one owner', radius: 0.003, tilt: 0, day: 24, craft: true, shy: 30_000_000, round: { id: 'sun', km: 198_253_552, days: 48_145_479.43 / 86_400, track: { lean: 1.074775, node: 316.87154, from: 298.51346 - (THEN * 86_400 / 48_145_479.43 % 1) * 360, oval: 0.2559656, low: 177.7935, flat: true } } },
]
export const CRAFT: (Body & { id: CraftId })[] = [
  { id: 'iss', name: 'International Space Station', say: 'As long as a football field, and somebody has been home since the year 2000', radius: 0.055, tilt: 0, day: 24, craft: true, round: { id: 'earth', km: over(418), days: minutes(92.9), track: { lean: 51.63, node: 40, from: 10 } } },
  { id: 'tiangong', name: 'Tiangong', say: 'The heavenly palace: three rooms the size of buses, with a crew of three', radius: 0.028, tilt: 0, day: 24, craft: true, round: { id: 'earth', km: over(389), days: minutes(92.3), track: { lean: 41.47, node: 170, from: 120 } } },
  { id: 'hubble', name: 'Hubble', say: 'Started with blurry eyes in 1990, got glasses in 1993, and has not blinked since', radius: 0.0075, tilt: 0, day: 24, craft: true, round: { id: 'earth', km: over(473), days: minutes(94), track: { lean: 28.47, node: 280, from: 200 } } },
  { id: 'chandra', name: 'Chandra', say: 'Sees X-rays, and goes a third of the way to the moon to have some peace', radius: 0.01, tilt: 0, day: 24, craft: true, round: { id: 'earth', km: over(74_418), days: minutes(3809), track: { lean: 76.7, node: 95, from: 60, oval: 0.744 } } },
  { id: 'webb', name: 'James Webb', say: 'Gold mirrors behind a sunshade like a tennis court, a million miles out, where it is cold and dark', radius: 0.012, tilt: 0, day: 24, craft: true, round: { id: 'earth', km: 1_620_000, days: 180 } },
  { id: 'gps', name: 'A GPS satellite', say: 'One of some thirty. All it ever says is what time it is, and that is how you know where you are', radius: 0.009, tilt: 0, day: 24, craft: true, round: { id: 'earth', km: over(20_180), days: minutes(718), track: { lean: 55, node: 0, from: 0 } } },
  { id: 'starlink', name: 'A Starlink', say: 'One of thousands. Somewhere down there somebody is watching a cat with it', radius: 0.008, tilt: 0, day: 24, craft: true, round: { id: 'earth', km: over(550), days: minutes(95.6), track: { lean: 53.05, node: 0, from: 0 } } },
  // ---------- gone for good, or as good as ----------
  ...DEEP,
  // ---------- nobody's ----------
  { id: 'layover', name: 'The Layover', say: 'A rest stop, open since before there were people. It blinks its lights at everybody', radius: 0.15, tilt: 0, day: 24, craft: true, port: 'layover', shy: 700_000, round: { id: 'moon', km: 2637, days: 0.1406, track: { lean: 24, node: 60, from: 30 } } },
  { id: 'teapot', name: 'A teapot', say: 'Between earth and Mars, too small for any telescope. It is still warm', radius: 0.004, tilt: 0, day: 24, craft: true, shy: 400_000, round: { id: 'sun', km: 1.26 * AU, days: 516 } },
]
/** What is around the earth in numbers too large to name each. of: how many there are of them, for each one that is drawn. */
export const SWARMS: { name: CraftId; km: number; days: number; lean: number; planes: number; each: number }[] = [
  { name: 'gps', km: over(20_180), days: minutes(718), lean: 55, planes: 6, each: 5 },
  { name: 'starlink', km: over(550), days: minutes(95.6), lean: 53.05, planes: 36, each: 11 },
  { name: 'starlink', km: over(540), days: minutes(95.4), lean: 53.2, planes: 36, each: 9 },
  { name: 'starlink', km: over(570), days: minutes(96), lean: 70, planes: 18, each: 6 },
  { name: 'starlink', km: over(560), days: minutes(95.8), lean: 97.6, planes: 6, each: 8 },
  { name: 'starlink', km: over(530), days: minutes(95.2), lean: 43, planes: 28, each: 10 },
]
/** From the equator of the earth to how everything else is measured, where its axis leans. */
export const upright = ([x, y, z]: V3): V3 => [x, y * Math.cos(TILT) + z * Math.sin(TILT), z * Math.cos(TILT) - y * Math.sin(TILT)]
/** Where along its way something is, from the middle of the earth. */
export function along(km: number, days: number, { lean, node, from, oval = 0, low = 0, flat }: Track, now: number): V3 {
  const mean = (((now / days) % 1) * 360 + from) * RAD
  // whoever is far out is slow, and hurries through the close part
  let e = oval > 0.8 ? Math.PI * (Math.round(mean / Math.PI / 2 - 0.5) * 2 + 1) : mean
  for (let i = 0; oval && i < 14; i++) e -= (e - oval * Math.sin(e) - mean) / (1 - oval * Math.cos(e))
  const [g, h, c, s] = [km * (Math.cos(e) - oval), km * Math.sqrt(1 - oval * oval) * Math.sin(e), Math.cos(low * RAD), Math.sin(low * RAD)]
  const [p, q] = [g * c - h * s, g * s + h * c]
  const [n, i] = [node * RAD, lean * RAD]
  const at: V3 = [p * Math.cos(n) - q * Math.cos(i) * Math.sin(n), q * Math.sin(i), -(p * Math.sin(n) + q * Math.cos(i) * Math.cos(n))]
  return flat ? at : upright(at)
}
/** The way that radar saw something on, as it lies now: the earth is thicker around the middle, and that turns every way around it a little each day. */
export function trackOf([day, rounds, oval, lean, node, low, mean, faster]: Elements, now: number) {
  const t = now - day
  const km = (398_600.4418 / ((rounds * 2 * Math.PI) / 86_400) ** 2) ** (1 / 3)
  const pull = 1.5 * 0.00108262998 * (6378.137 / (km * (1 - oval * oval))) ** 2 * rounds * 360
  const c = Math.cos(lean * RAD)
  // all that it did since is in from, and nothing is left for along to add
  return { km, days: 1 / rounds, track: { lean, oval, node: node - pull * c * t, low: low + (pull / 2) * (5 * c * c - 1) * t, from: mean + ((rounds * t) % 1) * 360 + faster * t * t * 360 } satisfies Track }
}
const fresh = new Map<CraftId, Elements>()
/** Takes what radar says about something, or forgets it again. */
export const follow = (id: CraftId, seen: Elements | null) => void (seen ? fresh.set(id, seen) : fresh.delete(id))
/** On which day somebody last measured where it is, if that is known. */
export const seenOn = (id: CraftId) => fresh.get(id)?.[0]
/** Where something with a way of its own is, from what it goes around. */
export function aloft(id: CraftId, round: NonNullable<Body['round']>, now: number): V3 {
  if (round.leaving) return round.leaving.at.map((v, i) => v + round.leaving!.pace[i] * (now - round.leaving!.day) * 86_400) as V3
  const seen = fresh.get(id)
  if (!seen) return along(round.km, round.days, round.track!, now)
  const { km, track } = trackOf(seen, now)
  return along(km, 1, track, 0)
}
/** Webb goes around a spot behind the earth, where nothing is, so that it never sits in our shadow. from: where the earth is, seen from the sun. */
export function behindUs(from: V3, km: number, days: number, now: number): V3 {
  const far = Math.hypot(...from)
  const out = from.map((v) => v / far) as V3
  // fitted to where it was at the end of 2026
  const a = (((now - THEN) / days) % 1) * Math.PI * 2 - 0.96
  const [side, up] = [Math.cos(a) * 620_000, Math.sin(a) * 400_000]
  const flat = Math.hypot(out[0], out[2])
  return [out[0] * km - (out[2] / flat) * side, out[1] * km + up, out[2] * km + (out[0] / flat) * side]
}
/** Halfway to Mars, and a little to the side. */
export const halfway = (earth: V3, mars: V3): V3 => {
  const way = earth.map((v, i) => mars[i] - v) as V3
  const flat = Math.hypot(way[0], way[2]) || 1
  return [earth[0] + way[0] / 2 + (way[2] / flat) * 60_000, earth[1] + way[1] / 2 + 15_000, earth[2] + way[2] / 2 - (way[0] / flat) * 60_000]
}
