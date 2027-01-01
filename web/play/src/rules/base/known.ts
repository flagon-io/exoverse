/**
 * What somebody knows of: where they have been, where a quest sends them, and how far they get. The maps name that, and count the rest without
 * saying what it is.
 */
import { beenTo, WALKS, WONDERS } from '../story/achievements'
import { TRIP } from '../earth/atlas'
import { type Landmark, LANDMARKS } from '../earth/landmarks'
import { bodyIdOf } from '../lore/homes'
import type { Seat } from './answers'
import type { BodyId } from '../space/planets'
import { reachOf, ringOf } from '../space/range'
import { open, type Quest, stepOf, type Story } from '../story/story'

const GOES = /^(visit|land):(.+)$/
export type Lead = { quest: Quest; how: 'visit' | 'land'; to: string }
/** The places that the quests on the list send one to right now. */
export const leads = (s: Story): Lead[] => open(s).flatMap((quest) => (stepOf(s, quest).step?.on ?? []).flatMap((on): Lead[] => { const m = GOES.exec(on); return m ? [{ quest, how: m[1] as Lead['how'], to: m[2] }] : [] }))

const FOOT = 364_567
type Spot = { lat: number; lon: number }
/** Feet between two spots on earth, well enough for what is close by. */
export const feetTo = (a: Spot, b: Spot) => Math.hypot((a.lat - b.lat) * FOOT, ((((a.lon - b.lon) % 360) + 540) % 360 - 180) * FOOT * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180))
/** From how close a sight is around the corner, whether one has been there or not. */
export const CLOSE = TRIP

/** The sights of the earth, by what somebody knows of them. led: a quest goes there, and says so itself. hidden: how many are left, and where, but never which. */
export type Sight = { id: string; name: string; lat: number; lon: number; /** The city, for a capitol. */ city?: string }
/** seats: the capitals there are. Where those are is no secret, so they go by their names from the start. */
export function sights(s: Story, here: Spot | null, seats: readonly Seat[] = []): { been: Sight[]; walked: { id: string; name: string; of: string; lat: number; lon: number }[]; led: { quest: Quest; at: Landmark }[]; near: Sight[]; hidden: Spot[]; capitals: Sight[] } {
  const was = beenTo(s)
  const led = leads(s).filter((l) => l.how === 'visit').flatMap(({ quest, to }) => { const at = LANDMARKS.find((l) => l.id === to); return at ? [{ quest, at }] : [] })
  const been = LANDMARKS.filter((l) => was.has(`seen:${l.id}`))
  const rest = WONDERS.filter((l) => !been.includes(l) && !led.some((o) => o.at === l))
  const near = here ? rest.filter((l) => feetTo(l, here) < CLOSE) : []
  const dome = (c: Seat): Sight => ({ id: c.drawn || `capitol ${c.region}`, name: c.name, city: c.city, lat: c.lat, lon: c.lon })
  const stood = (c: Seat) => was.has(c.drawn ? `seen:${c.drawn}` : `capital:${c.region}`)
  const drawn = new Set(seats.map((c) => c.drawn))
  return {
    been: [...been, ...seats.filter((c) => !c.drawn && stood(c)).map(dome)], led, near: near.filter((l) => !drawn.has(l.id)),
    capitals: seats.filter((c) => !stood(c) && !led.some((o) => o.at.id === c.drawn)).map(dome),
    walked: WALKS.flatMap((w) => w.spots.flatMap(([name, lat, lon], i) => (was.has(`way:${w.id}/${i}`) ? [{ id: `${w.id}/${i}`, name, of: w.name, lat, lon }] : []))),
    hidden: rest.filter((l) => !near.includes(l) && !drawn.has(l.id)).map(({ lat, lon }) => ({ lat, lon })),
  }
}

export type Off = { space: BodyId; site?: string }
export type How = 'been' | 'led' | 'reach'
/** How somebody knows of a place off the earth, or null if they don't. In reach is whatever their ship or their own door goes to. */
export function howKnown(s: Story, been: ReadonlySet<string>, led: ReadonlySet<string>, o: Off): How | null {
  const mark = `land:${o.site}`
  if (o.site && been.has(mark)) return 'been'
  if ((o.site && led.has(o.site)) || led.has(o.space)) return 'led'
  return ringOf(o.space) <= reachOf(s) ? 'reach' : null
}
/** Where on other worlds the quests lead: the name of a site, or of a whole world. */
export const ledOff = (s: Story): Set<string> => new Set(leads(s).flatMap((l) => (l.how === 'land' ? l.to : (bodyIdOf(l.to) ?? []))))
