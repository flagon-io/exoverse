/**
 * What doors run on. The early ones stand still and take solid charges; fluid is for a gun that opens the air. Without any it shoots blue, which never runs out and only goes home or to gates that have stamped one. What one is made of is found by ship, and each color opens something the one before it
 * can't: farther away, or in another way altogether. The better ones need a better gun first. The plan behind it is in docs/progression.md.
 */
import type { Load } from './goods'
import { type BodyId, body, starOf } from '../space/planets'
import type { Part, Story } from '../story/story'
import { LIGHT_YEAR } from '../space/galaxy'

export type Fluid = 'charge' | 'green' | 'purple' | 'red'
/** How far away something is, in the only steps that matter to a portal. */
export type Reach = 'sun' | 'stars' | 'beyond'
export const REACHES: Reach[] = ['sun', 'stars', 'beyond']
export const FLUIDS: Record<Fluid, { name: string; color: string; say: string; /** What has to be on the gun before it takes this. */ needs: Part; /** For one batch, and how many portals are in it. */ cost: Load; makes: number; /** How far it goes. */ reach?: Reach; /** And how far with something more on the gun. */ far?: { needs: Part; reach: Reach }; /** Thought up, but not to be had yet. */ soon?: true }> = {
  charge: { name: 'Charge', color: '#46b4ff', say: 'Moon metal, pressed until it glows. The blue doors of the Bureau eat one for every trip out, and the ring in your hall as well. The way back is free', needs: 'starter', cost: { metal: 6 }, makes: 2 },
  green: { name: 'Green', color: '#7bff4a', say: 'Blue, and somebody yellow. It goes anywhere you have been around our own sun, needs nothing at the other end, and would like to see more', needs: 'door', cost: { metal: 12 }, makes: 6, reach: 'sun', far: { needs: 'lens', reach: 'beyond' } },
  purple: { name: 'Purple', color: '#b25cff', say: 'Red and blue, thin and very cold. Any star in the galaxy, and the ground around it', needs: 'coil', cost: { crystal: 6, goo: 6 }, makes: 5, reach: 'stars' },
  red: { name: 'Red', color: '#ff4a4a', say: 'Blue, and something that you would rather keep. It goes down, and it is made in the lab and not at a bench', needs: 'door', cost: {}, makes: 1, soon: true },
}
/** What everybody has. It is built into the gun and costs nothing, and the other end is a gate that stands already. */
export const BLUE = { name: 'Blue', color: '#3f8bff', say: 'Home, and to every gate that has stamped you. It never runs out' }
export const ALL_FLUIDS = Object.keys(FLUIDS) as Fluid[]
/** How many portals fit into the gun, of each. */
export const TANK = 24

const GALAXY = 120_000 * LIGHT_YEAR
/** Which step away a place off the earth is. */
export function reachTo(id: BodyId, above = false): Reach {
  const b = body(id)
  const star = starOf(id)
  if (star === 'sun') return above ? 'stars' : 'sun'
  const [x, y, z] = b.at ?? (b.round && body(b.round.id).at) ?? (star && body(star).at) ?? [0, 0, 0]
  return b.sky || Math.hypot(x, y, z) > GALAXY ? 'beyond' : 'stars'
}
/** Whether a color goes that far, with what is on the gun. */
export const goes = (f: Fluid, kit: Story['kit'], to: Reach) => { const { needs, reach, far } = FLUIDS[f]; const best = far && kit.includes(far.needs) ? far.reach : reach; return !!best && kit.includes(needs) && REACHES.indexOf(best) >= REACHES.indexOf(to) }
/** What a portal to somewhere uses up: the plainest that goes there and that there is some of. */
export function fluidFor(s: Pick<Story, 'kit' | 'tank'>, to: Reach): Fluid | null {
  return ALL_FLUIDS.find((f) => goes(f, s.kit, to) && (s.tank[f] ?? 0) > 0) ?? null
}
/** What a door is made of that nobody has said yet where to: the one there is some of that goes the farthest. Nothing for whoever only has blue. */
export const farthest = (s: Pick<Story, 'kit' | 'tank'>): Fluid | null => REACHES.map((r) => fluidFor(s, r)).findLast((f) => f !== null) ?? null
/** Why there is no portal to somewhere, or nothing if there can be one. */
export function noPortal(s: Pick<Story, 'kit' | 'tank'>, to: Reach): string {
  if (!s.kit.includes('portalgun')) return 'You have no door that goes there. Take the ship'
  if (!s.kit.includes('door')) return 'Only blue makes a door so far: home, and to gates that have stamped you. Take the ship'
  if (fluidFor(s, to)) return ''
  const has = ALL_FLUIDS.find((f) => goes(f, s.kit, to))
  return has ? `Out of ${FLUIDS[has].name.toLowerCase()} fluid. Brew some at your workbench, or take the ship` : 'Your gun doesn’t shoot that far. The ship might go there'
}
