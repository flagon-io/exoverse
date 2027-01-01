/**
 * The first green door that somebody has made and shot themselves, which plays by itself wherever they are: what they shot flies, bursts, runs back together,
 * and is a door. docs/progression.md says what it is for, and game/firstgreen.ts draws it. Nobody says anything.
 */
import type { Doorway } from '../things/doorway'
import { type Moment, type Spot, through, turning } from './moments'
import type { V3 } from '../space/planets'

export const SECONDS = 8
/** When it gets there, when it begins to run back together, when there is a crack in the air, and when that is a door. */
export const [HITS, BACK, CRACK, DOOR] = [0.8, 2, 3, 4.9]
/** How far up the middle of it is, in feet. */
export const MIDDLE = 3.6
/** How far one goes toward it, and back again, with what one shot with still in one's hand. In feet. */
export const LEAN = 5.5
/** How many drops it bursts into. */
export const DROPS = 26
const line = (...p: [number, number][]) => { const [t, v] = [p.map((o) => o[0]), p.map((o) => o[1])]; return (at: number) => through(t, v, at) }
/** How far it has flown. */
export const flown = (at: number) => Math.min(1, at / HITS)
/** How far apart the drops are: quickly out, where they hang, and all the way back. */
const apart = line([HITS, 0], [HITS + 0.35, 0.9], [BACK, 1], [CRACK, 0])
const turned = line([BACK - 0.3, 0], [CRACK, 1])
/** Where a drop is: along the door, up from its middle, and out of it to whoever shot it. low: how far down there is room. */
export function dropAt(i: number, at: number, low: number): V3 {
  const k = apart(at)
  // each in its own place around the middle, and they turn as they are drawn in
  const a = i * 2.39996 + turned(at) * 2.6
  const far = (1.5 + 3.1 * Math.sqrt((i + 0.5) / DROPS)) * k
  return [Math.cos(a) * far, Math.max(-low + 0.2, Math.sin(a) * far * 1.1), 0.25 + (0.4 + (i % 5) * 0.32) * k]
}
/** How large a drop is, next to its usual size. */
export const sizeOf = (i: number, at: number) => (at < HITS || at >= CRACK ? 0 : (0.7 + (i % 4) * 0.35) * Math.min(1, (at - HITS) * 12))
/** The lump they come from, and run back into. */
export const lump = line([HITS, 1], [HITS + 0.3, 0.3], [BACK, 0.3], [CRACK, 1.5], [CRACK + 0.3, 0])
/** How wide and how high the door is: a crack first, which stays one for a moment. */
export const wide = line([CRACK - 0.1, 0], [CRACK + 0.35, 0.05], [CRACK + 0.8, 0.07], [CRACK + 1.4, 1.14], [DOOR, 1])
export const high = line([CRACK - 0.1, 0], [CRACK + 0.45, 0.92], [CRACK + 1.4, 1.05], [DOOR, 1])

/** How much light it throws in front of it: less as one gets used to it. */
export const shines = line([CRACK + 0.4, 0], [CRACK + 1.4, 1.15], [DOOR, 1], [DOOR + 1.3, 1], [SECONDS - 0.1, 0])

/** door: where it is. */
export function ownGreen(door: Pick<Doorway, 'x' | 'y' | 'z'>, does: Record<'bursts' | 'gathers' | 'opens' | 'settles', () => void>): Moment {
  const middle: Spot = () => [door.x, door.y + MIDDLE, door.z]
  const closer: Spot = (s) => { const [x, z] = [door.x - s.x, door.z - s.z]; const l = Math.hypot(x, z) || 1; const k = Math.max(0, Math.min(LEAN, l - 8)); return [s.x + (x / l) * k, s.y, s.z + (z / l) * k] }
  return {
    id: 'own-green', seconds: SECONDS, still: DOOR + 0.5, armed: true,
    eyes: [...turning(0, HITS, middle), [BACK, (s) => [s.x, s.y, s.z], middle], [DOOR, closer, middle], [DOOR + 1.3, closer, middle]],
    says: [],
    cues: [[HITS, does.bursts], [BACK, does.gathers], [CRACK + 0.7, does.opens], [SECONDS, does.settles]],
    faces: middle,
  }
}
