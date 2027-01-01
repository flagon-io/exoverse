/** A party, as one sees it: a few who play together and always see each other. Who is in it the server knows. */
import type { At, Bid, Party } from '../base/answers'
import type { Point } from '../home/plan'
import type { OutAt } from '../base/here'
import { body, type BodyId, onGlobe, type V3 } from '../space/planets'

/** What a name over a head and a line of the chat are written on or in, when it is somebody from one's party. */
export const PARTY = '#5ff0dc'
/** How long an invitation stands. */
export const STANDS = 10 * 60_000
/** The invitations that can still be answered. */
export const standing = (bids: Bid[], now: number) => bids.filter((b) => now - b.at < STANDS)
/** Whether one more may be asked. */
export const room = (p: Party) => p.people.length + p.asked.length < p.most
/** Who else is in a party that somebody asks into, in words. */
export const among = (b: Bid) => (b.with.length > 3 ? ` with ${b.with.slice(0, 2).join(', ')} and ${b.with.length - 2} more` : b.with.length ? ` with ${b.with.join(' and ')}` : '')

const FOOT = 0.0003048 // kilometers
/** Where somebody off the earth is, in feet from the middle of what they are close to. On the ground of it, all that is said is where on the globe. */
export function spotOut({ on, at, site }: Pick<OutAt, 'on' | 'at' | 'site'>): V3 {
  const r = site && body(on as BodyId)?.radius
  return r ? (onGlobe(site.lat, site.lon).map((v) => (v * r) / FOOT) as V3) : at
}
/** How many feet two are from each other off the earth, or null for those who are close to different things: then it is that which says where they are. */
export function gapOut(a: OutAt, b: OutAt): number | null {
  if (a.on !== b.on) return null
  const same = a.site && a.site.id === b.site?.id
  const [p, q] = same ? [a.site!.at, b.site!.at] : [spotOut(a), spotOut(b)]
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
}

/** Oneself, to tell from: on the earth, or by what one is off it. */
export type From = { at: Point } | { out: string }
/** Where somebody of the party is. live: where they were seen just now, if they are close enough to be seen. off: the same off the earth, in feet, or that they are in one's own ship. */
export function whereabouts(they: { at?: At | null; live?: Point | null; off?: number | 'aboard' }, me: From | null, scene: (at: At) => Point, say: { body: (id: string) => string; away: (feet: number) => string }): string {
  const { at, live, off } = they
  if (off === 'aboard') return 'With you'
  if (off !== undefined) return say.away(off)
  if (!at && !live) return 'Not playing'
  if (!me) return at?.out ? `By ${say.body(at.out)}` : 'Playing'
  if ('out' in me) return at?.out ? `By ${say.body(at.out)}` : 'On the earth'
  if (at?.out && !live) return `By ${say.body(at.out)}`
  const to = live ?? scene(at!)
  return say.away(Math.hypot(to[0] - me.at[0], to[1] - me.at[1]))
}
