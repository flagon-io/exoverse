/**
 * Which portal gun is in somebody's hand. All of them do the same: what a gun can do is in the parts one has made, and they sit on whichever body one
 * carries. One's own comes from Tilda, who built it on one's own bench. Hers is the old one: she keeps it, and it never gets any parts. The others are looks from the stores on Exo.
 */
import { BOUTIQUE, type Bought } from './boutiques'
import type { Part, Story } from '../story/story'

export type BoughtGun = { [K in Bought]: (typeof BOUTIQUE)[K]['slot'] extends 'gun' ? K : never }[Bought]
export type Body = 'old' | 'own' | BoughtGun
export const isGun = (id: string): id is BoughtGun => id in BOUTIQUE && BOUTIQUE[id as Bought].slot === 'gun'
export const BOUGHT_GUNS = (Object.keys(BOUTIQUE) as Bought[]).filter(isGun)
export const BODIES: Body[] = ['old', 'own', ...BOUGHT_GUNS]
/** What can be seen on a gun, in the order it usually comes in. */
export const ON_GUN = ['near', 'mid', 'door', 'coil', 'lens'] as const satisfies Part[]
export type OnGun = (typeof ON_GUN)[number]
/** And what can be seen on the cutter, which is the other tool: it takes things apart, and opens nothing. */
export const ON_CUTTER = ['blade', 'reach', 'ears'] as const satisfies Part[]
export type OnCutter = (typeof ON_CUTTER)[number]
export const bodyOf = (s: Pick<Story, 'on'>): Body => s.on.find(isGun) ?? 'own'
