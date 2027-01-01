/** What one has on and with one, place by place: which places there are, what each of them can do, and what makes that better. What it looks like is in Gear.tsx. */
import { type Made, type Part, PARTS, type Story, thought } from '../story/story'
import { FUELS } from '../space/range'
import { engineOf, ENGINES } from '../space/warp'
import { BOUTIQUE, type Slot } from './boutiques'
import { FAST, FINS, FLAMES, HIGH, packOf } from './pack'
import { ON_CUTTER } from './guns'

/** k: how much of the most there is, from 0 to 1. */
export type Stat = { name: string; k: number; say: string }
/** What a number is told in, for whoever thinks in meters. */
export type Units = { feet: (n: number) => string; speed: (perSecond: number) => string }
type Kit = Pick<Story, 'kit'>
export type Place = {
  name: string
  /** What it is, for whoever has it, and for whoever hasn't. */
  say: string; bare: string
  has: (s: Story) => boolean
  stats?: (s: Kit, u: Units) => Stat[]
  /** What can be put on it, in rows: in each of them the next one takes the place of the one before, or comes on top. */
  ups?: readonly (readonly Made[])[]
  /** Which things from the shops go there. */
  slots?: readonly Slot[]
}
const NONE = 'You have nothing for this yet. Some shops sell odd things.'
/** How far the gun shoots, step by step. */
const DOORS = ['Home, and gates that have stamped you', 'The earth, and all around our own sun', 'Every star in our galaxy', 'Other galaxies']
export const GEAR_PLACES = {
  head: { name: 'Head', say: 'On top of whatever else you wear.', bare: NONE, has: (s) => wears(s, ['head']), slots: ['head'] },
  back: { name: 'Back', say: 'It goes over the jetpack. Do not ask how.', bare: NONE, has: (s) => wears(s, ['back']), slots: ['back'] },
  steps: { name: 'Feet', say: 'What stays behind where you have walked.', bare: NONE, has: (s) => wears(s, ['steps']), slots: ['steps'] },
  gadget: { name: 'Pockets', say: 'As many at once as you like.', bare: NONE, has: (s) => wears(s, ['gadget', 'hand']), slots: ['gadget', 'hand'] },
  pet: { name: 'Company', say: 'They follow you. Some of them were asked.', bare: NONE, has: (s) => wears(s, ['pet']), slots: ['pet'] },
  pack: {
    name: 'Jetpack', say: 'Hold Space to go up, and Shift to go down. With both of them you stay where you are. J takes it off and puts it on.', bare: 'You don’t have one yet. It comes with a ship.', has: (s) => s.jetpack,
    stats: (s, u) => { const p = packOf(s); return [{ name: 'Height', k: Math.sqrt(p.high / HIGH[2]), say: `${u.feet(p.high)} over whatever is below you` }, { name: 'Speed', k: p.fast / FAST[2], say: u.speed(p.fast) }] },
    ups: [FLAMES, FINS],
  },
  cutter: {
    name: 'Cutter', say: 'Hold the mouse button to cut stones and plants. It also opens bolts.', bare: 'You don’t have one yet. A neighbor might.', has: (s) => s.kit.includes('cutter'),
    stats: ({ kit }, u) => { const has = (k: Made) => kit.includes(k); return [{ name: 'Cutting', k: has('blade') ? 1 : 0.45, say: has('blade') ? 'More than twice as fast' : 'Takes its time' }, { name: 'Reach', k: has('reach') ? 1 : 0.5, say: u.feet(has('reach') ? 44 : 22) }, { name: 'Scanner', k: has('ears') ? 1 : 0.5, say: has('ears') ? 'Large stones as well, from twice as far' : 'What is close' }] },
    ups: ON_CUTTER.map((k) => [k]),
  },
  gun: {
    name: 'Portal gun', say: 'Click to shoot a door, walk in, and pick on the map where to. Right click closes it.', bare: 'You don’t have one yet. Hardly anybody does.', has: (s) => s.kit.includes('portalgun'),
    stats: ({ kit }) => { const n = ['door', 'coil', 'lens'].filter((k) => kit.includes(k as Part)).length; return [{ name: 'Goes to', k: (n + 1) / 4, say: DOORS[n] }] },
    ups: [['coil', 'lens'], ['near', 'mid']], slots: ['gun', 'edge', 'drops', 'sound'],
  },
  blaster: { name: 'Blaster', say: 'Hold the button to fire, and the right one to aim. It gets hot. So do they.', bare: 'You don’t have one yet. Nor any reason to, so far.', has: (s) => s.kit.includes('blaster') },
  ship: {
    name: 'Ship', say: 'It always runs on the best that it has. Nothing to refuel.', bare: 'You don’t have one yet. Look up.', has: (s) => s.kit.includes('starter'),
    stats: ({ kit }) => { const e = engineOf(kit); return [{ name: 'Range', k: (e + 1) / 4, say: `${FUELS[e].goes}, on ${FUELS[e].name.toLowerCase()}` }] },
    ups: [ENGINES], slots: ['paint', 'exhaust', 'horn', 'extra'],
  },
} as const satisfies Record<string, Place>
export type PlaceId = keyof typeof GEAR_PLACES
export const placeOf = (id: PlaceId): Place => GEAR_PLACES[id]
/** What one wears stands on the left, and what one works with on the right. */
export const [WORN, TOOLED]: [PlaceId[], PlaceId[]] = [['head', 'back', 'steps', 'gadget', 'pet'], ['pack', 'cutter', 'gun', 'blaster', 'ship']]
/** What of the things from the shops is on there now. */
export const onAt = (s: Pick<Story, 'on'>, slots: readonly Slot[]) => s.on.filter((id) => slots.includes(BOUTIQUE[id].slot))
const wears = (s: Story, slots: Slot[]) => onAt(s, slots).length > 0

/** What the next piece of a row is, or nothing if all of it is on. */
export const nextOf = (s: Kit, row: readonly Made[]) => row.find((k) => !s.kit.includes(k)) ?? null
/** What anybody can know of by now: nothing of the rest is told, only that there is something. */
export const knownOf = (s: Story, k: Made) => s.kit.includes(k) || (!PARTS[k].soon && thought(s, k) && (!PARTS[k].after || s.kit.includes(PARTS[k].after)))
/** How many of all pieces for a place are on it. */
export function stepsOf(s: Kit, id: PlaceId): [on: number, all: number] {
  const all = placeOf(id).ups?.flat() ?? []
  return [all.filter((k) => s.kit.includes(k)).length, all.length]
}
/** What each stat would be with one more piece on it. */
export const after = (s: Kit, k: Made): Kit => ({ kit: [...s.kit, k] })
