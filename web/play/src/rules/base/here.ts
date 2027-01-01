/** Where a player is, as it goes over the line between the pages and the server. */
import { z } from './zod'

const n = z.number().min(-1e6).max(1e6)
const wide = z.number().min(-1e28).max(1e28) // also at the edge of what there is, some 3e27 feet away, and in the universes behind it
const at = z.strictObject({ e: n, s: n, x: n, z: n })
const three = z.tuple([wide, wide, wide])
/** What the ship burns, from sunlight on: one can tell by its fire. */
const FUEL = z.number().int().min(0).max(3).optional()
/** A player's ship: parked, or with somebody at the wheel. y: feet over the ground of the first home. pace: feet a second. */
const SHIP = z.strictObject({ at, y: n, yaw: n, pitch: n, roll: n, power: n, up: z.boolean(), pace: three, fuel: FUEL })
/** On the ground of something else than the earth, in feet from the middle of that place. craft: the ship there. */
const SITE = z.strictObject({ id: z.string().max(60), lat: n, lon: n, at: three, yaw: n, aboard: z.boolean(), craft: z.tuple([wide, wide, wide, n]).nullable() })
/** Off the earth: feet from the middle of a globe that has its north pole up, as in Sailing. */
const OUT = z.strictObject({ on: z.string().max(24), at: three, turn: z.tuple([n, n, n, n]), pace: three, power: n, fuel: FUEL, site: SITE.optional() })
/**
 * A game of bowling, for whoever stands near: in which alley (shopNumber), on which lane, what has fallen so far and what still stands, one bit
 * for each pin. ball: in both hands, or swung back. sent: how the one that is on its way left the hand. How it goes on from there follows by
 * itself, and is the same on every screen: see bowling.ts.
 */
const BOWLS = z.strictObject({
  at: z.number().int().min(0).max(9999), lane: z.number().int().min(0).max(99), rolls: z.array(z.number().int().min(0).max(10)).max(21), up: z.number().int().min(0).max(1023),
  ball: z.enum(['held', 'back']).optional(), sent: z.tuple([n, n, n, n]).optional(),
})
export type Bowls = z.infer<typeof BOWLS>
export const HERE = z.strictObject({
  at, y: n, yaw: n, car: z.tuple([n, n, n]).nullable(), kind: z.string().max(12).optional(),
  ship: SHIP.optional(), out: OUT.optional(),
  /** The player in whose ship they sit, by the id on the line. */
  with: z.string().max(40).optional(),
  /** The gun in their hand, for whoever draws them: its body, its parts, the color and how much is in it. See guns/armed.ts. */
  holds: z.string().max(90).optional(),
  bowls: BOWLS.optional(),
})
export type Here = z.infer<typeof HERE>
export type ShipAt = z.infer<typeof SHIP>
export type OutAt = z.infer<typeof OUT>
/** What the server says: who is near and where, who left, and how many there are to tell where one is. */
export type Told = { kind: 'here'; id: string; /** Whose account it is. */ who: string; name: string; here: Here } | { kind: 'gone'; id: string } | { kind: 'near'; count: number } | { kind: 'you'; /** What one is called on the line oneself. */ id: string } | { kind: 'beat' } | { kind: 'full'; /** How many can play at once. The line is closed after it, and tried again. */ count: number }
/** Tiles between two players who still hear of each other: from the ground, and when one of them is in the air. */
export const [EARSHOT, IN_THE_AIR] = [5, 40]
export const apart = (a: Here, b: Here) => Math.max(Math.abs(a.at.e - b.at.e), Math.abs(a.at.s - b.at.s))
/** Whether two players hear of each other. Off the earth there are so few that everybody does. */
export const hears = (a: Here, b: Here) => (a.out || b.out ? !!a.out && !!b.out : apart(a, b) <= (a.ship?.up || b.ship?.up ? IN_THE_AIR : EARSHOT))
