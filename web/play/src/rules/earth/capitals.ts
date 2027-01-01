/**
 * The capitals: one for every state and country, each in a file of its own under content/capitals. A Bureau anywhere has a door to the
 * one it belongs to, so what is worth building has to be built there and not once for every town. content/README.md says how to add to it.
 */
import { z } from '../base/zod'
import type { Landmark } from './landmarks'

const color = z.string().regex(/^#[0-9a-f]{6}$/, 'a color like #d9a93a')
export const STYLES = ['dome', 'cupola', 'drum', 'tower', 'round', 'open', 'hall', 'plain'] as const
export type Style = (typeof STYLES)[number]
export const BUILDING = z.strictObject({
  name: z.string().min(3).max(60),
  /** Feet along its front, and from there to the back. */
  wide: z.number().min(40).max(900),
  deep: z.number().min(40).max(900),
  /** Degrees clockwise from a front that looks south. */
  turn: z.number().min(-180).max(180),
  style: z.enum(STYLES),
  stone: color.optional(),
  dome: color.optional(),
  /** Feet to the top of it. */
  high: z.number().min(30).max(600).optional(),
  /** One that somebody drew by hand, by its name in src/rules/earth/landmarks.ts. */
  drawn: z.string().optional(),
})
export const CAPITAL = z.strictObject({
  /** ISO 3166: US-CO for a state, FR for a country. The file has the same name, in small letters. */
  region: z.string().regex(/^[A-Z]{2}(-[A-Z0-9]{1,3})?$/, 'an ISO 3166 code, like US-CO or FR'),
  name: z.string().min(2).max(80),
  city: z.string().min(1).max(60),
  at: z.tuple([z.number().min(-85).max(85), z.number().min(-180).max(180)]),
  building: BUILDING.optional(),
  /** What the clerk there has to say about it, a line at a time. */
  lines: z.array(z.string().min(3).max(160)).max(6).optional(),
  /** Who made it, for the plate at the door. */
  by: z.string().max(80).optional(),
})
export type Building = z.infer<typeof BUILDING>
export type Capital = z.infer<typeof CAPITAL>

/** How high its top is, if nobody said. */
export const highOf = (b: Building) => b.high ?? { dome: 130 + Math.min(b.wide, 500) * 0.27, cupola: 110, drum: 125, tower: 340, round: 60, open: 95, hall: 150, plain: 72 }[b.style]
/** The ground it takes, as for anything drawn by hand. */
export function markOf(c: Capital): (Omit<Landmark, 'id'> & { id: string }) | null {
  const b = c.building
  if (!b || b.drawn) return null
  const [r, long] = [b.deep / 2, Math.max(0, b.wide / 2 - b.deep / 2)]
  const n = Math.max(1, Math.ceil(long / Math.max(30, r)))
  return {
    id: `capitol ${c.region}`, name: b.name, lat: c.at[0], lon: c.at[1], turn: b.turn, pad: [b.wide / 2 + 20, b.deep / 2 + 36],
    clear: Array.from({ length: long ? n * 2 + 1 : 1 }, (_, i): [number, number, number] => [long ? -long + (long * i) / n : 0, 0, r * 1.15 + 12]),
  }
}
