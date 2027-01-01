/**
 * The jetpack: how high it lifts, and how fast it goes. It comes with the ship, in the story, and is made better at the workbench, one step
 * after the other. How high is counted from whatever is below: a roof, a rock, or the lawn. So a tall building is climbed roof by roof.
 */
import type { Story } from '../story/story'

/** What makes it lift higher, and what makes it faster: each step takes the place of the one before. */
export const FLAMES = ['flame', 'torch'] as const
export const FINS = ['fins', 'vanes'] as const
export const ON_PACK = [...FLAMES, ...FINS] as const
export type OnPack = (typeof ON_PACK)[number]
/** Feet over whatever is below, by how many of the flames one has. */
export const HIGH = [80, 300, 1000] as const
/** Feet a second flat out, by how many of the fins one has: 30, 45 and 70 miles an hour. */
export const FAST = [44, 66, 102] as const
/** How much of that one gets without running. */
export const EASY = 0.65
export type Pack = { high: number; fast: number; flames: number; fins: number }
const steps = (kit: readonly string[], all: readonly string[]) => all.filter((k) => kit.includes(k)).length
export function packOf({ kit }: Pick<Story, 'kit'>): Pack {
  const [flames, fins] = [steps(kit, FLAMES), steps(kit, FINS)]
  return { high: HIGH[flames], fast: FAST[fins], flames, fins }
}
/** Feet a second, up and at the end of its breath. */
const [RISE, SINK, SOFT] = [34, 10, 0.16]
/**
 * How fast it goes up a moment later, while it pushes. It pushes as hard as it has to: whatever pulls at the one who wears it, they rise alike, on
 * the moon as on the sun. Toward the end of its reach it gets slower, and there it hangs. Whoever comes from higher up, off a roof, is let down.
 * over: feet above whatever is below. high: how far it reaches.
 */
export function lifted(vy: number, over: number, seconds: number, high: number): number {
  const most = Math.min(RISE, (high - over) * (high > over ? 1.4 : SOFT))
  const want = Math.max(-SINK, most)
  return vy < want ? Math.min(want, vy + (vy < 0 ? 70 : RISE) * seconds) : Math.max(want, vy - 60 * seconds)
}
/** Whether that is as high as it goes. */
export const spent = (over: number, high: number) => over > high * 0.97 - 1
