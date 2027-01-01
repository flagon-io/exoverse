/** A house without what stands around it, for a lot that is too small for all of it, or for whoever would rather not have it. */
import type { Floor, Plan, Point } from './plan'

/** What can be taken off a home. The yard is all of these, and everything else that is out there. */
export type Off = 'yard' | 'fences' | 'shed' | 'beds' | 'lot'
export const OFF: Record<Off, string> = { yard: 'The whole yard', fences: 'Fences and hedges', shed: 'Shed', beds: 'Beds', lot: 'Lot outline' }

/** For a lot where nothing off the street is wide enough. */
export const ON_ROAD = 'It would stand on the street. There is no room beside it.'
/** What becomes of what has no room on a lot. */
export const leftOut = (left: string[]) => `There is no room here for ${left.length > 1 ? `${left.slice(0, -1).join(', ')} and ${left.at(-1)}` : left[0]}. In the Editor nothing is lost, and on a lot with room it is back.`

const NEAR = 3 // feet from the house: what is closer belongs to it, like a porch or a step
const FENCES = ['fence', 'hedge']

function off([x, z]: Point, [ax, az]: Point, [bx, bz]: Point) {
  const [u, v] = [bx - ax, bz - az]
  const k = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1)))
  return Math.hypot(x - ax - u * k, z - az - v * k)
}
const inside = (q: Point[], [x, z]: Point) => q.reduce((is, [a, b], i) => { const [c, d] = q[(i + q.length - 1) % q.length]; return b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a ? !is : is }, false)

type Things = Plan['floors'][Floor]['things']
/** Leaves things out, and writes down which: those that stay are still called by the same numbers in every layout. */
function without(f: Plan['floors'][Floor], keep: (t: Things[number]) => boolean): Pick<Plan['floors'][Floor], 'things' | 'gone'> {
  const [seen, gone]: [Record<string, number>, [string, number][]] = [{}, [...(f.gone ?? [])]]
  const before = new Set(gone.map(([kind, which]) => `${kind} ${which}`))
  const things = f.things.filter((t) => {
    do seen[t[0]] = (seen[t[0]] ?? 0) + 1
    while (before.has(`${t[0]} ${seen[t[0]]}`))
    if (keep(t)) return true
    gone.push([t[0], seen[t[0]]])
    return false
  })
  return { things, ...(gone.length && { gone }) }
}
/** reach: how far something comes toward the house from its middle, as a porch does. */
const floorsOf = (plan: Plan, keep: (at: Point, reach?: number) => boolean) => Object.fromEntries((Object.entries(plan.floors) as [Floor, Plan['floors'][Floor]][]).map(([name, { gone: _, ...f }]) => [name, {
  ...f,
  ...without(plan.floors[name], ([, x, z, w, d]) => keep([x, z], Math.min(w, d) / 2)),
  devices: f.devices.filter((d) => keep(d.at)),
}])) as Plan['floors']

/** Which of these a home has at all. */
export function has({ site, house }: Plan): Off[] {
  const fences = site.fences.length + site.gates.length + (site.fencing?.length ?? 0) > 0 || site.solids.some(([kind]) => FENCES.includes(kind))
  const beds = site.solids.some(([kind]) => kind === 'bed') || !!site.grounds?.some(([kind]) => kind === 'bed')
  const all: Off[] = [...(fences ? ['fences' as const] : []), ...(site.shed.length ? ['shed' as const] : []), ...(beds ? ['beds' as const] : []), ...(site.lot ? ['lot' as const] : [])]
  const more = site.solids.length + site.trees.length + site.spruces.length + site.junipers.length + site.shrubs.length + house.yard.length + (site.grounds?.length ?? 0) > 0
  return all.length || more ? ['yard', ...all] : []
}

/** Its fences, shed, beds, trees and the ground around it stay behind, and so does all that stands out there. Or only some of them do. */
export function bare(plan: Plan, less: readonly Off[] = ['yard']): Plan {
  if (less.includes('yard')) return alone(plan)
  let { site, floors } = plan
  if (less.includes('fences')) site = { ...site, fencing: undefined, fences: [], gates: [], swing: [], solids: site.solids.filter(([kind]) => !FENCES.includes(kind)) }
  if (less.includes('beds')) site = { ...site, solids: site.solids.filter(([kind]) => kind !== 'bed'), ...(site.grounds && { grounds: site.grounds.filter(([kind]) => kind !== 'bed') }) }
  if (less.includes('lot')) {
    const { lot: _, ...rest } = site
    site = rest
  }
  let house = plan.house
  if (less.includes('shed') && site.shed.length) {
    const { shed, shed_door: _, ...rest } = site
    const own = (q: Point[]) => q.length > 0 && q.every((p) => inside(shed, p) || shed.some((a, i) => off(p, a, shed[(i + 1) % shed.length]) < NEAR))
    site = { ...rest, shed: [], solids: rest.solids.filter(([, q]) => !own(q)) }
    floors = floorsOf(plan, (p) => !inside(shed, p))
    house = {
      ...house,
      roofs: Object.fromEntries(Object.entries(house.roofs).filter(([, all]) => !all.every(([q]) => own(q)))),
      gables: house.gables.filter(([line]) => !own(line.map(([x, z]): Point => [x, z]))),
      yard: house.yard.filter(([q]) => !own(q)),
      posts: house.posts.filter(([p]) => !own([p])),
    }
  }
  return { ...plan, site, floors, house }
}

function alone(plan: Plan): Plan {
  const { house: walls } = plan.site
  const by = (p: Point, reach = 0) => inside(walls, p) || walls.some((a, i) => off(p, a, walls[(i + 1) % walls.length]) < NEAR + reach)
  // an outline counts as part of the house if all of it is that close, or if it covers the house
  const kept = (q: Point[]) => q.every((p) => by(p))
  const some = (q: Point[]) => q.some((p) => by(p))
  const { shed_door: _, lot: __, sidewalk: ___, apron: ____, grounds: _____, mailbox: ______, fencing: ________, ...site } = plan.site
  const { craft: _______, ...rest } = plan
  const h = plan.house
  // a porch belongs to its door, however far out its posts are
  const porches = Object.entries(h.roofs).filter(([name]) => name.startsWith('porch')).flatMap(([, all]) => all.map(([q]) => q))
  return {
    ...rest,
    floors: floorsOf(plan, by),
    site: {
      ...site,
      shed: [], planned: [], fences: [], gates: [], swing: [], street: [],
      solids: site.solids.filter(([kind, q]) => ![...FENCES, 'bed'].includes(kind) && kept(q)),
      trees: [], spruces: [], junipers: [],
      shrubs: site.shrubs.filter(([x, z]) => by([x, z])),
    },
    house: {
      ...h,
      roofs: Object.fromEntries(Object.entries(h.roofs).filter(([, all]) => all.some(([q]) => some(q)))),
      gables: h.gables.filter(([line]) => line.every(([x, z]) => by([x, z])) || porches.some((q) => inside(q, [(line[0][0] + line[1][0]) / 2, (line[0][1] + line[1][1]) / 2]))),
      yard: h.yard.filter(([q]) => some(q)),
      posts: h.posts.filter(([p, , , tone]) => tone || by(p)),
    },
  }
}
