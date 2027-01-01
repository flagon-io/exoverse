/** What one can put up off the earth, by what one has for it. Nobody arrives on their first planet with a house in the trunk. */
import { type Kind, KINDS, type Module, ORDER } from './outposts'
import { type Gear, PARTS, past, type Story } from '../story/story'

/** Which kit something comes out of, or the quest it is a reward for. */
export const FROM: Record<Kind, { gear: Gear; quest?: string }> = {
  dome: { gear: 'camp' }, solar: { gear: 'camp' }, tank: { gear: 'camp' }, lamp: { gear: 'camp' }, pad: { gear: 'camp' }, chair: { gear: 'camp' },
  flag: { gear: 'camp', quest: 'camp' }, gnome: { gear: 'camp', quest: 'camp' },
  greenhouse: { gear: 'crate' }, drill: { gear: 'crate' }, dish: { gear: 'crate' }, rover: { gear: 'crate' },
}
/** Why somebody can't put something up, or nothing if they can. */
export function noBuild(s: Pick<Story, 'kit' | 'done'>, kind: Kind): string {
  const { gear, quest } = FROM[kind]
  if (!s.kit.includes(gear)) return gear === 'camp' ? 'You have nothing to build with out here yet' : `A ${KINDS[kind].name.toLowerCase()} needs the ${PARTS[gear].name.toLowerCase()}`
  return quest && !past(s as Story, quest) ? `First somewhere to come back to, then a ${KINDS[kind].name.toLowerCase()}` : ''
}
export const buildable = (s: Pick<Story, 'kit' | 'done'>) => ORDER.filter((k) => !noBuild(s, k))
/** The first thing in a change to an outpost that somebody has nothing for. What stood there before stays theirs. */
export function tooSoon(s: Pick<Story, 'kit' | 'done'>, was: Module[], now: Module[]): string {
  const many = (all: Module[], k: Kind) => all.filter((m) => m.kind === k).length
  return ORDER.filter((k) => many(now, k) > many(was, k)).map((k) => noBuild(s, k)).find(Boolean) ?? ''
}
