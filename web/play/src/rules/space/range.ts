/**
 * How far the ship goes, and on what. A fuel is a key: one gets it once, and the best one there is is the one that burns. Each has an end, which
 * is a place and not a matter of patience. The server knows the rings as well (internal/story/range.go), and says no to whatever happened behind
 * the last one that somebody has.
 */
import { LEAGUE } from './calling'
import { reachTo } from '../things/fluids'
import { LIGHT_YEAR } from './galaxy'
import { type BodyId, bodyNamed, SITES } from './planets'
import { flies, type Made, open, past, type Quest, QUESTS, type Story } from '../story/story'
import { type Engine, engineOf } from './warp'

/** One for each engine: what is around the earth, as far as the sun carries; all of our own sun; our galaxy; and the rest. */
export type Ring = 0 | 1 | 2 | 3
export type Fuel = { name: string; /** What it goes to, for whoever has it. */ goes: string; /** The part it burns in, and the quest that has it. */ part: Made | null; quest: string }
export const FUELS: readonly [Fuel, Fuel, Fuel, Fuel] = [
  { name: 'sunlight', goes: 'The moon, Venus and Mars', part: null, quest: 'ship' },
  { name: 'moon metal', goes: 'Everything around our own sun', part: 'burner', quest: 'burner' },
  { name: 'frostfire', goes: 'Every star in our galaxy', part: 'fold', quest: 'fold' },
  { name: 'oddium', goes: 'Other galaxies', part: 'throat', quest: 'throat' },
]
/** What there is to do now to get to a quest: the quest itself, or the first one on the way to it that is open. */
export function wayTo(s: Story, id: string): Quest | null {
  const [all, seen] = [open(s), new Set<string>()]
  const go = (id: string): Quest | null => {
    const q = QUESTS.find((o) => o.id === id)
    if (!q || seen.has(id) || past(s, id)) return null
    seen.add(id)
    return all.find((o) => o.id === id) ?? (q.after ?? []).reduce<Quest | null>((found, a) => found ?? go(a), null)
  }
  return go(id)
}
/** The quest to put on the list for a fuel: until the mine runs, moon metal is a matter of the mine. */
export const questFor = (s: Story, r: Ring) => (r === 1 && !past(s, 'mine') ? 'mine' : FUELS[r].quest)

const RINGS = { near: 0, inner: 0, outer: 1, star: 2, far: 3 } as const
/** Which one something lies in. What is made up lies where its star does. */
export function ringOf(id: BodyId): Ring {
  const l = LEAGUE[id]
  return l ? RINGS[l] : bodyNamed(id) && reachTo(id) === 'beyond' ? 3 : 2
}

// ---------- the end of it ----------
export const AU = 149_597_870.7
/** How much sun there is, that far from it in kilometers: 1 at home. */
export const sunlight = (km: number) => (AU / Math.max(km, AU * 0.05)) ** 2
/** Where the tape on the panel goes soft, where the sun begins to be too little, and where the ship turns around. In the distance from the sun to the earth; Mars never gets farther out than 1.67. */
export const [HOT, WEAK, DARK] = [0.52, 1.69, 1.8]
/** The last thing that goes around our sun is Pluto, and the last that ever left it is Voyager 1. */
export const LAST = 250
/** And how far our galaxy is worth calling one, in light years. The same as in reachTo. */
export const RIM = 120_000
const ease = (k: number) => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v) }
/** How fast the ship is out there, as a share of what its engine can do; more than one closer to the sun. outward: whether it leaves the sun behind. On the way back it has it in front. */
export function push(e: Engine, km: number, outward = true) {
  if (e) return 1
  const au = km / AU
  return Math.min(2.2, sunlight(km)) * (1 - (outward ? 0.86 : 0) * ease((au - WEAK) / (DARK - WEAK)))
}
/** What stops it there, if anything does. km: from the sun. */
export type End = 'dark' | 'hot' | 'last' | 'rim'
export function endOf(e: Engine, km: number): End | null {
  if (e === 0) return km > DARK * AU ? 'dark' : km < HOT * AU ? 'hot' : null
  return e === 1 && km > LAST * AU ? 'last' : e === 2 && km > RIM * LIGHT_YEAR ? 'rim' : null
}
/** Where it went no farther: two lines, and which ring begins there. That one is not told. */
export const ENDS: Record<End, { title: string; say: string; next: Ring }> = {
  dark: { title: 'Out of sun', say: 'Your ship runs on sunlight, and out here there isn’t enough of it to push a pigeon', next: 1 },
  hot: { title: 'Too much sun', say: 'Your ship runs on a solar panel, and the tape that holds it is going soft', next: 1 },
  last: { title: 'The last of our sun', say: 'Your ship runs on moon metal. That goes around one sun, and this was it', next: 2 },
  rim: { title: 'The end of the stars', say: 'Your ship runs on frostfire. That folds the way from star to star, and there are no more of them', next: 3 },
}
/**
 * Why no course is set for something. It never says what would get there, nor which quest has it: that is for somebody to find out, and to be pleased about.
 */
export const tooFar = (name: string, e: Engine, hot = false) => `${name.replace(/^./, (a) => a.toUpperCase())} is too ${hot ? 'hot for a panel that is held by tape' : `far for ${FUELS[e].name}`}`
/** The small sun in the corner: how many of its rays are left, and a word for it. */
export const SUNS = [['No sun', 0], ['A candle', 0.33], ['A third', 0.42], ['Half', 0.62], ['Full sun', 1.6], ['More than enough', Infinity]] as const
export function sunAt(km: number): { rays: number; say: string } {
  const [l, n] = [sunlight(km), SUNS.findIndex(([, most]) => sunlight(km) < most)]
  return { rays: l < 1 / DARK ** 2 ? 0 : n, say: l < 1 / DARK ** 2 ? SUNS[0][0] : SUNS[n][0] }
}

// ---------- who gets there ----------
/** The parts that a door of one's own takes, by how far it goes: to all of our sun, to the stars, and past them. */
export const DOORS = ['door', 'coil', 'lens'] as const
/** How far out somebody can have got by themselves: with the ship, or with a door of their own. Less than nothing for whoever has neither. */
export const reachOf = (s: Story): Ring | -1 => Math.max(flies(s) ? engineOf(s.kit) : -1, ...DOORS.map((p, i) => (s.kit.includes(p) ? i + 1 : -1))) as Ring | -1
/** Where the story takes one along, whatever one has: up with the rocket, and through Tilda's door. The places that are not out there at all only have one way in, and that is part of it. */
export const CARRIED = ['land:wreck']
/** The first trips that lead to no place in particular. */
export const FAR: Record<string, Ring> = { 'out:star': 2, 'back:galaxy': 3 }
/** Where something can only have happened, or null for what isn't about a place out there. */
export function ringIn(what: string): Ring | null {
  if (CARRIED.includes(what)) return null
  if (FAR[what]) return FAR[what]
  const [verb, ...rest] = what.split(':')
  if (verb === 'land') { const l = LEAGUE[SITES.find((o) => o.id === rest.join(':'))?.on ?? '']; return l ? RINGS[l] : null }
  if (!['near', 'sight', 'eye', 'real', 'deep', 'clear', 'gap', 'slow', 'through'].includes(verb)) return null
  const l = LEAGUE[rest[rest.length - 1]]
  return l ? RINGS[l] : null
}
/** Whether somebody could have got to where that happened. A friend may take them farther: they see it then, and the story waits. */
export const reached = (s: Story, what: string) => { const r = ringIn(what); return r === null || r <= reachOf(s) }
/** Whether one's own ship can be there: where its engine goes, where it already is, and behind a black hole for whoever comes out again. */
export const sails = (s: Story, on: string) => { const r = RINGS[LEAGUE[on] ?? 'star']; return r <= engineOf(s.kit) || s.kit.includes('lens') || (!!s.ship && r <= RINGS[LEAGUE[s.ship.at.on] ?? 'star']) }
/** Whether the quest for a fuel has come up yet. */
export const known = (s: Story, r: Ring) => { const id = questFor(s, r); return past(s, id) || open(s).some((q) => q.id === id) }
export const RING_OF = RINGS
