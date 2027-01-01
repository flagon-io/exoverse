/**
 * What goes around the stars that nobody ever looked at closely. Every star one sees in the galaxy is a real place to go: its worlds are
 * made up from its number, the same ones for everybody and for good, so nothing but the number has to be kept. A star is `x12`, its
 * worlds are `x12b`, `x12c` and on, as astronomers have it, and the moon of one of them is `x12c1`.
 * Those with a plain number are the bright ones that one sees from far off. The other hundred billion, and those in all the other
 * galaxies, are in deep.ts: they have an address instead of a number, and are made just like these.
 */
import { AIMS, ANDROMEDA, BEYOND } from './beyond'
import { type Cube, deepAround, deepOf, deepSighted, type Galaxy, galaxiesAround, galaxyHere, galaxySighted, HOME, into, isFar, nameIn, outOf, rollOf, SHAPES, type SortId, sortOf, spot, starIn, strewn, wholeOf, wide } from './deep'
import { kmOf, LIGHT_YEAR, type Speck, specks, yearsOf } from './galaxy'
import { FIRST, HOMES, STARS } from '../lore/homes'
import type { Body, V3 } from './planets'
import { dice } from '../base/rough'
import { isSight, lieOf, NEST, type SightId, starsOf } from './sights'

export type MadeId = `x${string}`
/** The colors, the sky and the ground of somewhere one can stand. */
export type Look = { ground: string; low: string; light: string; sky: string | null; haze?: [near: number, far: number]; craters: number; hills: number; mountains: number; rocks: string; sun: string; /** Where its light comes from, when that isn't the usual corner of the sky, and what light there is in the shade: from above, and from below. */ way?: [number, number, number]; air?: [sky: string, ground: string] }
export const KINDS = {
  lush: 'Green and wet, and full of life', ocean: 'Islands in a sea without an end', desert: 'Dunes, wind and a long way between drinks', ice: 'Frozen right through',
  lava: 'Still not done cooling off', toxic: 'It smells the way it looks', crystal: 'It rings when one walks on it', barren: 'Dust and stones, and not a sound', gas: 'Clouds all the way down',
} as const
export type Kind = keyof typeof KINDS
/** What a world is like, for whoever paints it or its ground. */
export type World = { kind: Kind; look: Look; /** As seen from above: the ground, what is scattered over it, how many craters. */ paint: { base: string; patches: string[]; craters: number; sea?: string; caps?: string }; /** How much grows there, from 0 to 1. */ green: number }

/** How many of the galaxy's stars have a number: the bright ones, which are drawn from anywhere. */
export const STAR_COUNT = 42_000
const AU = 149_597_870.7
const SUN = 695_700
let drawn: ReturnType<typeof specks> | null = null
/** All of them, in light years from the middle of the galaxy. */
export const starfield = () => (drawn ??= specks(STAR_COUNT, 9))
/** The nebulas and far galaxies that have stars of their own to go to, each with its row of numbers after those of our galaxy. New ones go at the end, or everybody's finds would move. */
export type NestId = SightId | 'andromeda'
export const NESTS: NestId[] = ['pillars', 'cliffs', 'ringnebula', 'phantom', 'cartwheel', 'quintet', 'andromeda']
/** Andromeda is as large as our own galaxy, and what is drawn of it is what there is to go to: see scene/space/galaxy.ts. */
export const THERE = { stars: 30_000, seed: 33, wide: 60_000 }
const rowOf = (id: NestId) => (id === 'andromeda' ? THERE.stars : NEST)
const firstOf = (id: NestId) => NESTS.slice(0, NESTS.indexOf(id)).reduce((n, o) => n + rowOf(o), STAR_COUNT)
/** How far it goes around its middle, in light years. */
const wideOf = (id: NestId) => (id === 'andromeda' ? THERE.wide : BEYOND.find((b) => b.id === id)!.radius / LIGHT_YEAR)
export type Nest = { id: NestId; /** The number of its first star. */ first: number; /** In light years, as starfield() has it. */ stars: Speck[]; middle: V3; wide: number }
const nests = new Map<NestId, Nest>()
export function nestOf(id: NestId): Nest {
  let nest = nests.get(id)
  if (!nest) {
    const { at, radius } = BEYOND.find((b) => b.id === id)!
    const [x, y] = [ANDROMEDA.long, ANDROMEDA.up]
    const [right, up, home]: V3[] = isSight(id) ? lieOf(...AIMS[id]) : [x, y, [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]]
    const stars = !isSight(id) ? specks(THERE.stars, THERE.seed).map((s): Speck => ({ ...s, at: yearsOf(at!.map((v, i) => v + (right[i] * s.at[0] + up[i] * s.at[1] + home[i] * s.at[2]) * LIGHT_YEAR) as V3) })) : starsOf(id).map((s): Speck => ({ at: yearsOf(at!.map((v, i) => v + (right[i] * s.at[0] + up[i] * s.at[1] + home[i] * s.at[2]) * radius) as V3), kind: s.young ? 1 : 0, big: s.big }))
    nests.set(id, (nest = { id, first: firstOf(id), stars, middle: yearsOf(at!), wide: wideOf(id) }))
  }
  return nest
}
/** A star by its number, wherever it is. */
export function speckOf(n: number): Speck | null {
  if (n < STAR_COUNT) return starfield()[n] ?? null
  if (n >= FIRST) return pinned[n - FIRST] ?? null
  const id = NESTS.findLast((o) => n >= firstOf(o))!
  return nestOf(id).stars[n - firstOf(id)] ?? null
}
/** One past the last of the stars that nobody comes from. */
export const UNPINNED = NESTS.reduce((n, id) => n + rowOf(id), STAR_COUNT)
/** The stars of the homeworlds, which are where they are, and as they are: see lore/homes.ts. Their numbers are the last ones. */
export const pinned: Speck[] = STARS.map((s) => ({ at: s.at, kind: s.sort === 'white' || s.sort === 'blue' ? 1 : 0, big: 1 }))
/** One past the last number there is. */
export const LAST = FIRST + STARS.length
/** Every row of stars that is worth a look from somewhere: ours from inside the galaxy, and a nest for whoever is in it or close to it. */
const rowsAt = ([x, y, z]: V3, close = 6): { first: number; stars: Speck[] }[] => [
  ...(Math.hypot(x, y, z) < 4e5 ? [{ first: 0, stars: starfield() }, { first: FIRST, stars: pinned }] : []),
  ...NESTS.filter((id) => { const m = yearsOf(BEYOND.find((b) => b.id === id)!.at!); return Math.hypot(m[0] - x, m[1] - y, m[2] - z) < wideOf(id) * close }).map(nestOf),
]

/** hue in degrees, the rest from 0 to 1. */
export function hex(hue: number, much: number, light: number) {
  const h = ((hue % 360) + 360) % 360
  const a = much * Math.min(light, 1 - light)
  return '#' + [0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return Math.round((light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, '0') }).join('')
}
const [HEADS, MIDDLES, TAILS] = [
  ['Ka', 'Ve', 'Or', 'Zu', 'Mi', 'Tho', 'Ae', 'Bel', 'Qua', 'Ny', 'Sar', 'Eri', 'Lo', 'Uv', 'Pha', 'Dro', 'Is', 'Gly', 'Tam', 'Hes', 'Wo', 'Cy', 'Jor', 'Ru'],
  ['la', 'ri', 'do', 'mu', 'ne', 'so', 'va', 'thi', 'ko', 'ze', 'lu', 'ga', 'pi', 'ra'],
  ['n', 'ra', 'th', 'x', 'lis', 'mar', 'dun', 'ka', 'von', 'tis', 'bo', 'rei', 'qua', 'nox', 'pel', 'gu', 'sk', 'ria'],
]
type Tongue = [heads: string[], middles: string[], tails: string[]]
/** A name that can be said out loud. */
export function called(roll: () => number, [heads, middles, tails]: Tongue = [HEADS, MIDDLES, TAILS]) {
  const one = (all: string[]) => all[Math.floor(roll() * all.length)]
  return one(heads) + (roll() < 0.6 ? one(middles) : '') + one(tails)
}
const SECOND = ['Major', 'Minor', 'Reach', 'Deep', 'Prime', 'Rest', 'Gate', 'Lantern', 'Hollow', 'Drift']

type Sort = { say: string; color: string; sun: string; size: [least: number, most: number]; /** How warm it is around it, for its size. */ heat?: number }
const OLD: Sort[] = [
  { say: 'A small red star that will outlive all the others', color: '#ff6b3d', sun: '#ffb08a', size: [0.2, 0.5] },
  { say: 'An orange star, warm and patient', color: '#ff9e4a', sun: '#ffd9ae', size: [0.6, 0.85] },
  { say: 'A yellow star, much like home', color: '#ffd45c', sun: '#fff1cf', size: [0.9, 1.3] },
  { say: 'A red giant, near its end and in no hurry', color: '#ff5533', sun: '#ffa98a', size: [14, 42] },
]
const YOUNG: Sort[] = [
  { say: 'A white star, brighter than it needs to be', color: '#dfe6ff', sun: '#ffffff', size: [1.4, 2.2] },
  { say: 'A blue star that burns through everything it has', color: '#9fbcff', sun: '#e8efff', size: [2.6, 6.5] },
]
/** All there are among the many without a number: see deep.ts. */
export const DEEP: Record<SortId, Sort> = {
  blue: { ...YOUNG[1], heat: 1.6 }, white: { ...YOUNG[0], heat: 1.6 }, giant: OLD[3], yellow: OLD[2], orange: OLD[1], red: { ...OLD[0], size: [0.12, 0.5] },
  dwarf: { say: 'What is left of a star. As small as a planet, and still white hot', color: '#eaf2ff', sun: '#f6f9ff', size: [0.008, 0.014], heat: 3 },
  ember: { say: 'Not quite a star. It never caught fire, and glows like a stove', color: '#c2452e', sun: '#ff9a74', size: [0.09, 0.12], heat: 0.3 },
}
const pick = <V>(all: readonly V[], roll: number) => all[Math.min(all.length - 1, Math.floor(roll * all.length))]
const between = ([a, b]: readonly [number, number], k: number) => a + (b - a) * k

/** Everything that decides how a world looks. */
function worldOf(kind: Kind, roll: () => number, sun: string): World {
  const own = roll() * 360
  const rough = { craters: 0.1 + roll() * 0.3, hills: 7 + roll() * 8, mountains: 800 + roll() * 1600 }
  const haze: [number, number] = [500 + roll() * 500, 9000 + roll() * 7000]
  const make = (ground: string, low: string, light: string, sky: string | null, rocks: string, more: Partial<Look> = {}, paint: Partial<World['paint']> = {}, green = 0): World => ({
    kind, green, look: { ground, low, light, sky, haze: sky ? haze : undefined, rocks, sun, ...rough, ...more },
    paint: { base: ground, patches: [low, light, rocks], craters: Math.round((more.craters ?? rough.craters) * 160), ...paint },
  })
  if (kind === 'lush') {
    // grass of any color but gray, under a sky that goes with it
    const [g, s] = [roll() < 0.5 ? 85 + roll() * 60 : own, 175 + roll() * 190]
    return make(hex(g, 0.44, 0.52), hex(g + 28, 0.42, 0.38), hex(g - 22, 0.58, 0.66), hex(s, 0.55, 0.74), hex(g + 160, 0.16, 0.48), { craters: 0 }, { sea: hex(s + 15, 0.55, 0.45), caps: roll() < 0.6 ? '#f4f7f2' : undefined, craters: 0 }, 0.75 + roll() * 0.25)
  }
  if (kind === 'ocean') {
    const s = 165 + roll() * 60
    return make(hex(42 + roll() * 16, 0.6, 0.75), hex(s, 0.4, 0.55), hex(50, 0.7, 0.86), hex(s + 10, 0.6, 0.78), hex(s, 0.15, 0.5), { craters: 0, hills: 5 + roll() * 4, mountains: 500 }, { base: hex(s, 0.6, 0.45), patches: [hex(s, 0.6, 0.39), hex(s - 8, 0.55, 0.53), hex(48, 0.55, 0.72)], craters: 0 }, 0.45 + roll() * 0.3)
  }
  if (kind === 'desert') {
    const g = 12 + roll() * 38
    return make(hex(g, 0.62, 0.62), hex(g - 8, 0.52, 0.47), hex(g + 8, 0.78, 0.76), hex(g + (roll() < 0.3 ? 160 : 6), 0.55, 0.78), hex(g - 12, 0.42, 0.4), { hills: 12 + roll() * 6 }, {}, 0.12 + roll() * 0.25)
  }
  if (kind === 'ice') {
    const g = 185 + roll() * 70
    return make(hex(g, 0.4, 0.86), hex(g, 0.42, 0.66), hex(g, 0.4, 0.96), hex(g + 20, 0.45, roll() < 0.4 ? 0.28 : 0.8), hex(g, 0.3, 0.72), { mountains: 1600 + roll() * 1200 }, { craters: 30 }, roll() * 0.25)
  }
  if (kind === 'lava') return make(hex(345 + roll() * 30, 0.16, 0.3), hex(14 + roll() * 16, 0.95, 0.52), hex(350, 0.14, 0.42), hex(8 + roll() * 20, 0.55, 0.36), hex(350, 0.18, 0.2), { craters: 0.5, mountains: 2000 }, { patches: [hex(16, 0.95, 0.52), hex(350, 0.15, 0.22), hex(30, 1, 0.6)], craters: 20 }, roll() * 0.1)
  if (kind === 'toxic') {
    const g = roll() < 0.5 ? 62 + roll() * 35 : 275 + roll() * 45
    return make(hex(g, 0.44, 0.48), hex(g + 40, 0.42, 0.34), hex(g - 12, 0.7, 0.62), hex(g - 15, 0.55, 0.62), hex(g + 180, 0.24, 0.36), { haze: [120, 3200] }, {}, 0.4 + roll() * 0.4)
  }
  if (kind === 'crystal') {
    return make(hex(own, 0.34, 0.58), hex(own + 40, 0.42, 0.42), hex(own - 30, 0.65, 0.78), hex(own + 180, 0.42, 0.24), hex(own + 60, 0.75, 0.68), { mountains: 2200 }, {}, 0.3 + roll() * 0.3)
  }
  if (kind === 'gas') {
    const c = [0, 24, -18, 40, 12].map((d, i) => hex(own + d, 0.3 + (i % 2) * 0.25, 0.5 + ((i * 3) % 5) * 0.08))
    return make(c[0], c[1], c[2], c[3], c[4], {}, { base: c[0], patches: c, craters: 0 })
  }
  const [s, l] = [roll() * 0.2, 0.45 + roll() * 0.25]
  return make(hex(own, s, l), hex(own + 12, s, l * 0.72), hex(own - 12, s, Math.min(0.9, l * 1.25)), null, hex(own, s, l * 0.82), { craters: 0.7 + roll() * 0.5 })
}

const LETTERS = 'bcdefgh'
/** Lighter for more than nothing, darker for less. */
function shade(color: string, by: number) {
  const to = by > 0 ? 255 : 0
  return '#' + [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * (1 - Math.abs(by)) + to * Math.abs(by)).toString(16).padStart(2, '0')).join('')
}
/** One that somebody comes from: made up like any other, except for what is known about it. */
function buildHome(i: number): Body[] {
  const [star, roll] = [STARS[i], dice(i * 6151 + 89)]
  const sort = DEEP[star.sort]
  const id: MadeId = `x${FIRST + i}`
  const radius = between(sort.size, 0.3 + roll() * 0.4) * SUN
  const out: Body[] = [{ id, name: star.name, say: star.say, radius, tilt: roll() * 20, day: 200 + roll() * 2000, star: sort.color, at: kmOf(star.at) }]
  let [km, letter] = [Math.max(6e7, radius * 26), 0]
  let planet: Body | null = null
  for (const h of HOMES.filter((o) => o.star === star.id)) {
    const made = worldOf(h.kind, roll, sort.sun)
    const [low, light] = [shade(h.ground, -0.26), shade(h.ground, 0.3)]
    const wet = h.kind === 'ocean'
    const world: World = {
      kind: h.kind, green: h.green,
      look: { ...made.look, ground: h.ground, low: wet ? made.look.low : low, light, sky: h.sky, haze: h.sky ? made.look.haze ?? [700, 12_000] : undefined, craters: h.kind === 'barren' ? 0.35 : made.look.craters },
      paint: wet || h.kind === 'gas' ? { ...made.paint, ...(wet ? { patches: [...made.paint.patches, h.ground] } : { base: h.ground, patches: [low, light, h.sky!, shade(h.ground, 0.5)] }) } : { ...made.paint, base: h.ground, patches: [low, light, ...(h.kind === 'lava' ? made.paint.patches.slice(0, 1) : [])] },
    }
    const gravity = h.kind === 'gas' ? undefined : Math.round((h.moon ? 0.3 + (h.radius / 9200) * 0.9 : 0.4 + (h.radius / 9200) * 0.8) * 100) / 100
    const b: Body = { id: '' as MadeId, name: h.name, say: h.say, radius: h.radius, tilt: roll() * 30, day: 14 + roll() * 30, world, ...(gravity ? { gravity } : { gas: 0.94 }), ...(h.rings && { rings: [1.4, 2.1] as [number, number] }) }
    if (h.moon && planet) Object.assign(b, { id: `${planet.id}1`, round: { id: planet.id, km: planet.radius * (planet.gas ? 4.2 : 13), days: 4 + roll() * 9 } })
    else {
      Object.assign(b, { id: `${id}${LETTERS[letter++]}`, round: { id, km, days: 365 * (km / AU) ** 1.5 + 1 } })
      planet = b
      km = Math.max(km * (1.5 + roll() * 0.5), km + 60 * h.radius)
    }
    out.push(b)
  }
  return out
}
/** A star with a number. */
function build(n: number): Body[] {
  if (n >= FIRST) return buildHome(n - FIRST)
  const speck = speckOf(n)!
  const roll = dice(n * 7919 + 13)
  const old = speck.kind === 0
  const sort = old ? OLD[roll() < 0.07 ? 3 : Math.floor(roll() * 3)] : YOUNG[speck.big > 0.5 ? 1 : 0]
  return family(`x${n}`, kmOf(speck.at), roll, sort, old ? 0.55 : 1.6, () => 2 + Math.floor(roll() * 5))
}
/** What the worlds of a galaxy have in common: how their names sound, and a kind there is more of than anywhere else. */
type Custom = { tongue: Tongue; taste: Kind | null; much: number }
const customs = new Map<string, Custom>()
const KIND_IDS = Object.keys(KINDS) as Kind[]
export function customOf(g: Galaxy): Custom | undefined {
  if (g === HOME) return undefined
  let c = customs.get(g.key)
  if (!c) {
    const roll = wide(g.seed[0], g.seed[1], 7, 0xc057)
    const some = (all: string[], many: number) => { const from = Math.floor(roll() * all.length); const step = [1, 5, 7, 11, 13][Math.floor(roll() * 5)]; return Array.from({ length: many }, (_, i) => all[(from + i * step) % all.length]) }
    const tongue: Tongue = [some(HEADS, 7), some(MIDDLES, 4), some(TAILS, 5)]
    c = { tongue, taste: roll() < 0.75 ? pick(KIND_IDS, roll()) : null, much: 0.15 + roll() * 0.4 }
    if (customs.size > 200) customs.clear()
    customs.set(g.key, c)
  }
  return c
}
/** One of the many without. */
function buildDeep(cube: Cube, n: number): Body[] {
  starIn(cube, n)
  const [at, sort] = [outOf(cube.g, [spot.x, spot.y, spot.z]), DEEP[sortOf(spot.rank, cube.young)]]
  const roll = rollOf(cube, n)
  // from a lonely rock to a crowd
  return family(nameIn(cube, n), at, roll, sort, sort.heat ?? 0.55, () => 1 + Math.floor(roll() ** 1.3 * 7), customOf(cube.g))
}
const WHOLE = { spiral: ['Whirl', 'Eddy', 'Carousel'], barred: ['Ferry', 'Hinge', 'Paddle'], egg: ['Lamp', 'Pearl', 'Loaf'], lens: ['Plate', 'Coin', 'Saucer'], ring: ['Ring', 'Hoop', 'Crown'], ragged: ['Crumb', 'Smudge', 'Spill'] } as const
/** A whole galaxy, as something to fly to. */
function buildWhole(g: Galaxy): Body[] {
  const roll = wide(g.seed[0], g.seed[1], 3, 0x9a1a)
  const name = `${called(roll, customOf(g)?.tongue)} ${pick(WHOLE[g.shape], roll())}`
  return [{ id: `x${g.key}`, name, say: SHAPES[g.shape], radius: g.reach * LIGHT_YEAR, tilt: 0, day: 24, mist: true, at: g.at }]
}
/** A star and whatever goes around it, the star first and each moon behind its planet. */
function family(id: MadeId, at: V3, roll: () => number, sort: Sort, heat: number, count: () => number, custom?: Custom): Body[] {
  const name = called(roll, custom?.tongue) + (roll() < 0.3 ? ` ${pick(SECOND, roll())}` : '')
  const radius = between(sort.size, roll()) * SUN
  const star: Body = { id, name, say: sort.say, radius, tilt: roll() * 20, day: 200 + roll() * 2000, star: sort.color, at }
  const out = [star]
  const many = count()
  let km = Math.max(12e6, radius * (22 + roll() * 16))
  // how warm it is there: 1 where water stays water
  const mild = Math.sqrt(radius / SUN) * heat * AU
  let ground = false
  for (let i = 0; i < many; i++) {
    const warm = mild / km
    const last = i === many - 1
    const p = roll()
    let kind: Kind = (last && !ground) ? 'lush' : warm > 3 ? pick(['lava', 'lava', 'barren', 'desert', 'crystal'] as const, p) : warm > 0.55 ? pick(['lush', 'lush', 'ocean', 'desert', 'toxic', 'crystal'] as const, p) : pick(['gas', 'gas', 'ice', 'ice', 'barren', 'crystal'] as const, p)
    if (custom?.taste && roll() < custom.much && !(last && !ground)) kind = custom.taste
    ground ||= kind !== 'gas'
    const own: MadeId = `${id}${LETTERS[i]}`
    const world = worldOf(kind, roll, sort.sun)
    const big = kind === 'gas' ? 24_000 + roll() * 52_000 : 1800 + roll() ** 1.4 * 7400
    const ringed = roll() < (kind === 'gas' ? 0.5 : 0.1)
    out.push({
      id: own, name: called(roll, custom?.tongue), say: KINDS[kind], radius: big, tilt: roll() * 40, day: 9 + roll() * 50, world,
      ...(kind === 'gas' ? { gas: 0.92 + roll() * 0.06 } : { gravity: Math.round((0.3 + (big / 9200) * 0.9 + roll() * 0.2) * 100) / 100 }),
      ...(ringed && { rings: [1.35 + roll() * 0.3, 1.9 + roll() * 0.6] as [number, number] }),
      round: { id, km, days: 365 * (km / AU) ** 1.5 + 1 },
    })
    if (roll() < (kind === 'gas' ? 0.8 : 0.3)) {
      const k = pick(['barren', 'ice', 'barren', 'lush', 'crystal', 'ice', 'desert'] as const, roll())
      const r = big * (kind === 'gas' ? 0.05 + roll() * 0.05 : 0.18 + roll() * 0.14)
      out.push({ id: `${own}1`, name: called(roll, custom?.tongue), say: `A moon of ${out.at(-1)!.name}. ${KINDS[k]}`, radius: r, tilt: roll() * 10, day: 20 + roll() * 90, gravity: Math.round((0.12 + (r / 9200) * 0.9) * 100) / 100, world: worldOf(k, roll, sort.sun), round: { id: own, km: big * (9 + roll() * 14), days: 3 + roll() * 20 } })
    }
    km = Math.max(km * (1.55 + roll() * 0.75), km + 60 * big)
  }
  return out
}

/** How many of its own radii one stops in front of a star: far enough back to have about half of its worlds in view. */
export function haltAt(star: Body) {
  const all = systemOf(star.id).filter((b) => b.round?.id === star.id)
  return all.length ? (all[all.length >> 1].round!.km * 1.35) / star.radius : 11
}

const FORM = /^x(0|[1-9]\d{0,4})([b-h]1?)?$/
export const isMade = (id: string): id is MadeId => id.startsWith('x')
/** The star that a made up world, or star, belongs to. A whole galaxy is on its own. */
export function rootOf(id: string): MadeId | null {
  const m = FORM.exec(id)
  if (m) return +m[1] < LAST && speckOf(+m[1]) ? `x${m[1]}` : null
  const dash = id.indexOf('-')
  if (dash < 0) return wholeOf(id) ? (id as MadeId) : null
  const root = id.replace(/[b-h]1?$/, '')
  return kept.has(root) || deepOf(id) ? (root as MadeId) : null
}
const kept = new Map<string, Body[]>()
/** A star and its worlds, by the id of any of them. */
export function systemOf(id: string): Body[] {
  const root = rootOf(id)
  if (!root) return []
  let all = kept.get(root)
  if (!all) {
    // whoever looks at the whole sky doesn't need to have all of it in mind
    if (kept.size > 400) kept.delete(kept.keys().next().value!)
    const [deep, whole] = [deepOf(root), wholeOf(root)]
    kept.set(root, (all = deep ? buildDeep(deep.cube, deep.n) : whole ? buildWhole(whole) : build(+root.slice(1))))
  }
  return all
}
export const madeBody = (id: string): Body | undefined => systemOf(id).find((b) => b.id === id)

/** The star one looks at, or the galaxy: at and way as in the frame of planets.ts, in kilometers from the sun. The closer one wins where two are nearly in line. */
export function sighted(at: V3, way: V3, wide = 0.022): MadeId | null {
  const [p, q] = [yearsOf(at), yearsOf(way, true)]
  const l = Math.hypot(...q) || 1
  const [vx, vy, vz] = [q[0] / l, q[1] / l, q[2] / l]
  let [best, least] = [null as MadeId | null, Infinity]
  let row = -1
  for (const { first, stars } of rowsAt(p)) for (let i = 0; i < stars.length; i++) {
    const s = stars[i].at
    const [x, y, z] = [s[0] - p[0], s[1] - p[1], s[2] - p[2]]
    const along = x * vx + y * vy + z * vz
    if (along < 0.02) continue
    const off = Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along)) / along
    if (off > wide) continue
    const cost = off / wide + along / (first ? 3e4 : 9000)
    if (cost < least) [row, least] = [first + i, cost]
  }
  if (row >= 0) best = `x${row}`
  const g = galaxyHere(at)
  if (g) {
    const [from, to] = [into(g, at), into(g, way.map((v) => v / l) as V3, true)]
    const near = deepSighted(g, from, to, wide)
    if (near && near.cost < least) [best, least] = [near.id, near.cost]
    // from afar any of those will do that it is painted with
    if (!best && isFar(g)) for (const s of paintOf(g).stars) {
      const [x, y, z] = [s.at[0] - from[0], s.at[1] - from[1], s.at[2] - from[2]]
      const along = x * to[0] + y * to[1] + z * to[2]
      const off = along > 0.02 ? Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along)) / along : Infinity
      if (off < wide && off / wide + along / g.reach < least) [best, least] = [s.id, off / wide + along / g.reach]
    }
    if (best || Math.hypot(...from) < g.reach * 1.5) return best
  }
  const whole = best ? null : galaxySighted(at.map((v) => v / LIGHT_YEAR) as V3, way.map((v) => v / l) as V3, wide)
  // the one that one is at already is nowhere to go
  return whole && whole.key !== g?.key ? `x${whole.key}` : best
}
export type Painted = { id: MadeId; at: V3; young: boolean; rank: number; sort: SortId }
const paints = new Map<string, { stars: Painted[]; more: (many: number) => boolean }>()
/** The stars that a galaxy is painted with from afar, in light years about its middle. There are none of them until somebody asks for more, some at a time. */
export function paintOf(g: Galaxy) {
  let p = paints.get(g.key)
  if (!p) {
    const [stars, all] = [[] as Painted[], strewn(g, PAINTED)]
    let over = false
    p = { stars, more: (many) => { for (let i = 0; i < many && !over; i++) { const { value, done } = all.next(); if (done) over = true; else if (value) stars.push(value) } return over } }
    if (paints.size > 5) paints.delete(paints.keys().next().value!)
    paints.set(g.key, p)
  }
  return p
}
/** With how many. */
export const PAINTED = 24_000
/** The stars around a spot in the galaxy, the closest first: how far in light years, and which. bright: only those that have a number, or that a galaxy is painted with. */
export function around([x, y, z]: V3, many: number, bright = false) {
  const far = (at: V3) => Math.hypot(at[0] - x, at[1] - y, at[2] - z)
  const out: { id: MadeId; far: number }[] = rowsAt([x, y, z]).flatMap(({ first, stars }) => stars.map(({ at }, i) => ({ id: `x${first + i}` as MadeId, far: far(at) })))
  const g = galaxyHere(kmOf([x, y, z]))
  if (g) {
    const p = into(g, kmOf([x, y, z]))
    if (!bright) for (const s of deepAround(g, p, many)) out.push({ id: nameIn(s.cube, s.n), far: s.far })
    else if (isFar(g)) for (const s of paintOf(g).stars) out.push({ id: s.id, far: Math.hypot(s.at[0] - p[0], s.at[1] - p[1], s.at[2] - p[2]) })
  }
  return out.sort((a, b) => a.far - b.far).slice(0, many)
}
/** The star closest to a spot, given in kilometers from the sun, and how far that is; between galaxies, the closest of those. bright: as above. */
export function closest(at: V3, bright = false): { id: MadeId; km: number } | null {
  const [x, y, z] = yearsOf(at)
  let [best, least] = [-1, Infinity]
  for (const { first, stars } of rowsAt([x, y, z], 2)) for (let i = 0; i < stars.length; i++) {
    const s = stars[i].at
    const d = (s[0] - x) ** 2 + (s[1] - y) ** 2 + (s[2] - z) ** 2
    if (d < least) [best, least] = [first + i, d]
  }
  let out: { id: MadeId; km: number } | null = best < 0 ? null : { id: `x${best}`, km: Math.sqrt(least) * LIGHT_YEAR }
  const g = galaxyHere(at)
  if (g) {
    const p = into(g, at)
    if (!bright) {
      const [s] = deepAround(g, p, 1)
      if (s && (!out || s.far * LIGHT_YEAR < out.km)) out = { id: nameIn(s.cube, s.n), km: s.far * LIGHT_YEAR }
    } else if (!out && isFar(g)) for (const s of paintOf(g).stars) {
      const km = Math.hypot(s.at[0] - p[0], s.at[1] - p[1], s.at[2] - p[2]) * LIGHT_YEAR
      if (!out || km < out.km) out = { id: s.id, km }
    }
  }
  if (out || g) return out
  const [near] = galaxiesAround(at.map((v) => v / LIGHT_YEAR) as V3, 1)
  return near ? { id: `x${near.key}`, km: near.far * LIGHT_YEAR } : null
}
export const yearsBetween = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / LIGHT_YEAR
