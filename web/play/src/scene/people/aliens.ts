/**
 * Whoever lives out there. Each species is a file in species/, with its own way to be put together and to get about.
 *
 *   buildAlien(shape, skin, wear?, name?, dress?, kind?): Alien         somebody in particular. With a name they get what NAMED has for it, or else dress by themselves
 *     dress: puts on more, with the kit of species/kit.ts
 *   stranger(seed, { size?, species?, kind?, light? }): Stranger  somebody: the same seed is always the same one, dressed and with their shopping. Of twenty nine are nearly people, six are animals or plants, three are chaos and two are things
 *     species: 'near', 'grown', 'natural' (both of these), 'chaos' or 'things' for one sort, 'mantis' for one people so that a place can be home to somebody, or a list to pick from
 *     kind: 'child', 'elder' and so on, out of rules/people/peoples.ts; without it a crowd has some of each. size: how many times its usual size. light: for crowds far off: one shape, no ink, no face that moves
 *   Alien = { root, high, wide, tick(seconds, speed, talking), feel(what, seconds?), look(at), dispose() }
 *     high: feet from the ground to the top, hat included. wide: feet from the middle to the side, to walk around
 *
 *     feel: makes a face (see rules/people/faces.ts), for a while or from now on. look: keeps its eyes on a place in the world, or on nothing in particular with null
 *
 *   giant(kind, { seed?, skin?, ground?, landed?, light? }): Giant  one of the large ones, from 12 feet to 128. stranger() never deals them out: they need room
 *     On top of an Alien: name, says, foot (what it covers), under (how high one can walk under it), and push and deck, which go straight into `pushes` and `decks` of a town. More in giants.ts
 *
 * They look to -z, their feet are at y 0, and they look at whoever is in front of them.
 */
import { restingFace } from '@/rules/people/faces'
import { CHAOS, GROWN, kindFrom, NATURAL, NEAR, type People, peopleOf, THINGS } from '@/rules/people/peoples'
import { dice } from '@/rules/base/rough'
import { type Form, MADE, SPECIES, type Shape } from '@/scene/people/species'
import { type Alien, type Build, build, paint, type Species } from '@/scene/people/species/kit'
import { NAMED } from '@/scene/people/species/named'
import { wear } from '@/scene/people/species/wardrobe'

export { type Alien, type Form, type Shape, SPECIES }
export { giant, type Giant, type GiantKind, GIANTS } from './giants'

const seedOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 999_983, 7)
export function buildAlien(shape: Form, skin: string, cloth = '#5a46a0', name?: string, dress?: (b: Build) => void, kind?: string): Alien {
  let over = 0
  const a = build(MADE[shape], { kind: kind ?? (name ? NAMED[name]?.kind : undefined), skin, wear: cloth, roll: dice(seedOf(shape + skin + cloth + ((name && NAMED[name]?.once) ?? name ?? ''))), rest: (name && NAMED[name]?.face) || restingFace(name ?? shape + skin + cloth), dress(b) {
    dress?.(b)
    if (!name) return
    const kit = NAMED[name]
    const on = kit ? wear(b, kit.hat ?? null, kit.thing ?? null, kit.colors ?? [cloth, cloth], 0, true) : own(b)
    over = on.high
    return on.move
  } })
  return Object.assign(a, { high: a.high + over })
}

const CLOTH = ['#5a46a0', '#c0432f', '#2f7f9a', '#e0a52c', '#4f7a5a', '#2a3f6a', '#b8577f', '#efdcb4', '#7a5a3a', '#35b8ae', '#1d3a3a', '#d9772f']
/** What anybody may have on, and with them. The rest of the wardrobe comes with a job. */
const [ANY_HAT, ANY_THING] = [['bowler', 'party', 'cone', 'beret', 'straw', 'pan', 'crown', 'pot', 'fish'], ['bag', 'case', 'mug', 'umbrella', 'balloon', 'paper', 'herring', 'lamp']]
const own = (b: Build) => wear(b, b.roll() < 0.6 ? b.one(ANY_HAT) : null, b.roll() < 0.7 ? b.one(ANY_THING) : null, [b.one(CLOTH), b.one(CLOTH)], b.some(-0.12, 0.12))

/** Those that belong to a place, and don't walk the streets of others. */
const LOCAL: Shape[] = ['knight', 'hood', 'keeper', 'waiter']
const DEALT = Object.fromEntries(Object.entries({ near: NEAR, grown: GROWN, natural: NATURAL, chaos: CHAOS, things: THINGS }).map(([sort, all]) => [sort, all.map((p) => p.id as Shape).filter((n) => !LOCAL.includes(n))])) as Record<Sort, Shape[]>
/** Of every twenty so many are of that sort. Nearly people lead, and things are a treat. */
const MIX: Sort[] = (['near', 'grown', 'chaos', 'things'] as const).flatMap((sort, i) => Array<Sort>([9, 6, 3, 2][i]).fill(sort))
/** Which sort, and how many of that sort came before. */
function sorted(n: number): [Sort, number] {
  const [turn, place] = [Math.floor(n / MIX.length), ((n % MIX.length) + MIX.length) % MIX.length]
  const deal = dice(turn * 173 + 29)
  const order = MIX.map((sort) => [sort, deal()] as const).sort((a, b) => a[1] - b[1]).map(([sort]) => sort)
  const own = order.filter((s) => s === order[place]).length
  return [order[place], turn * own + order.slice(0, place).filter((s) => s === order[place]).length]
}
/** Every kind has its turn before the first one comes back, so that nobody stands next to their own. */
function dealt(from: readonly Shape[], n: number) {
  const [turn, place] = [Math.floor(n / from.length), ((n % from.length) + from.length) % from.length]
  const deal = dice(turn * 131 + 17)
  return from.map((s) => [s, deal()] as const).sort((a, b) => a[1] - b[1])[place][0]
}
type Sort = 'near' | 'grown' | 'natural' | 'chaos' | 'things'
export type Who = Shape | Sort | readonly Shape[]
export type Stranger = Alien & { shape: Shape; /** Child, worker, elder: see `kinds` in rules/people/peoples.ts. */ kind: string; skin: string }
export function stranger(seed: number, { size = 1, species, kind, light = false }: { size?: number; species?: Who; kind?: string; light?: boolean } = {}): Stranger {
  const n = Math.round(seed)
  const roll = dice(Math.imul(n + 1, 7919))
  const shape = !species ? ((sort, nth) => dealt(DEALT[sort], nth))(...sorted(n)) : typeof species !== 'string' ? dealt(species, n) : species in DEALT ? dealt(DEALT[species as Sort], n) : (species as Shape)
  const [made, people]: [Species, People] = [SPECIES[shape], peopleOf(shape)!]
  const as = people.kinds.find((o) => o.id === kind) ?? kindFrom(people, roll())
  // where they aren't all the same, everybody has their own shade. That of the old ones has been washed more often
  const skin = made.alike ? paint(made.skins[0]) : paint(made.skins[Math.floor(roll() * made.skins.length)]).offsetHSL((roll() - 0.5) * 0.09, (roll() - 0.5) * 0.12, (roll() - 0.5) * 0.07)
  if (as.id === 'elder') skin.lerp(paint('#c9c4bc'), 0.3)
  const cloths = made.cloths ?? CLOTH
  const cloth = cloths[made.alike ? 0 : Math.floor(roll() * cloths.length)]
  const tall = size * (as.size[0] + roll() * (as.size[1] - as.size[0]))
  let over = 0
  const dress = (b: Build) => { const on = made.cloths ? wear(b, null, made.things && as.id !== 'child' && b.roll() < 0.6 ? b.one(made.things) : null, [cloth, b.one(made.cloths)]) : own(b); over = on.high; return on.move }
  const color = `#${skin.getHexString()}`
  const a = build(made, { skin: color, wear: cloth, roll, rest: restingFace(`stranger ${seed}`), size: tall, broad: 0.92 + roll() * 0.18, kind: as.id, light, dress })
  return Object.assign(a, { shape, kind: as.id, skin: color, high: a.high + over * tall })
}
