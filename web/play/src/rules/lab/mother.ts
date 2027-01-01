/**
 * The mother: a culture in a jar in the lab, the way bakers keep one for sourdough, and in it whatever doors are made of that is not a
 * machine. She is nobody's mother, and she is not Tilda. She wants three things that one has grown, and to be fed. So
 * far she knows of the first. See docs/progression.md.
 */
import { cropOf } from '../things/garden'
import type { Story } from '../story/story'

/** What she wants, one after the other: something green of this earth, something that has never seen the sun, something from another sky. */
export const WANTS = ['green', 'pale', 'far'] as const
export type Mother = { /** Whether her jar stands on its shelf in the lab. */ here: boolean; /** What she has been given of that. */ given: string[]; /** What she ate last, which one can see. */ ate: string; at: number }
/** How long a meal lasts her, in seconds. She never starves. */
export const MEAL = 4 * 3600
export const hungry = (s: Story, now: number) => !s.mother.at || now - s.mother.at >= MEAL
/** Gives her a handful of what one has picked. told: what the story hears of it. */
export function feed(s: Story, crop: string, now: number): { story: Story; told: string } | null {
  const c = cropOf(crop)
  const has = s.basket[crop] ?? 0
  const first = !s.mother.given.includes(WANTS[0])
  if (!c || !has || !s.mother.here || (first ? !c.herb : !hungry(s, now))) return null
  const { [crop]: _, ...rest } = s.basket
  return { story: { ...s, basket: has > 1 ? { ...rest, [crop]: has - 1 } : rest, mother: { here: true, given: first ? [...s.mother.given, WANTS[0]] : s.mother.given, ate: crop, at: now } }, told: first ? 'mother:green' : 'mother:fed' }
}
