/**
 * What there is to know about each people beyond what peoples.ts says of them, by the same id: where they live, how they came to look
 * like that, and what others still talk about. Whom they like and can't stand is in ties.ts, as that takes two.
 */
import { PEOPLES } from '../people/peoples'
import type { AgeId, FactionId } from './ages'
import { RETURNED } from './kin.chaos'
import { GREW } from './kin.grown'
import { NEARLY } from './kin.near'
import { MADE } from './kin.things'

export type KinId = (typeof PEOPLES)[number]['id']
/** since: from which age on they are the way they are, and looks: why. year: when they did what others still talk about, counted from the night the war ended. */
export type Row = [home: string, faction: FactionId, since: AgeId, looks: string, year: number, deed: string, custom: string, food: string, greeting: string, curse: string, proverb: string]
export type Kin = { id: KinId; home: string; faction: FactionId; since: AgeId; looks: string; year: number; deed: string; custom: string; food: string; greeting: string; curse: string; proverb: string }

const ROWS: Record<KinId, Row> = { ...NEARLY, ...GREW, ...RETURNED, ...MADE }
export const KIN: Kin[] = PEOPLES.map(({ id }) => {
  const [home, faction, since, looks, year, deed, custom, food, greeting, curse, proverb] = ROWS[id]
  return { id, home, faction, since, looks, year, deed, custom, food, greeting, curse, proverb }
})
export const kinOf = (id: string) => KIN.find((k) => k.id === id)
/** Everybody who comes from there. */
export const nativesOf = (home: string) => KIN.filter((k) => k.home === home)
