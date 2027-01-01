/**
 * The numbers on a player's page, by which players are compared. They are read out of the story the way achievements are, and the server works
 * them out by this same list (internal/story/records.go). None of them says how much money somebody has, where they live, or where they are.
 */
import { beenTo, type Group, heard, sumOf } from './achievements'
import type { Story } from './story'

export type RecordOf = {
  id: string
  name: string
  /** What is counted, for whoever wonders. */
  say: string
  group: Group
  icon: string
  /** What counts, all of it together, as for an achievement. */
  of: string[]
  money?: boolean
  /** The quest that has to have come up before anybody hears of it. */
  until?: string
}
export const RECORDS: RecordOf[] = [
  { id: 'steps', name: 'Achievements', say: 'Every step of every one', group: 'odd', icon: 'cup', of: ['steps'] },
  { id: 'quests', name: 'Quests', say: 'Finished, whichever they were', group: 'story', icon: 'story', of: ['quests'] },
  { id: 'wonders', name: 'Famous places', say: 'Stood in front of', group: 'here', icon: 'earth', of: ['been:seen:*'] },
  { id: 'capitals', name: 'Capitals', say: 'Of states and of countries', group: 'here', icon: 'map', of: ['been:capital:*'] },
  { id: 'stamps', name: 'Stamps', say: 'From different Visitors’ Bureaus', group: 'here', icon: 'hand', of: ['stamps'] },
  { id: 'landed', name: 'Places off the earth', say: 'Set foot in', group: 'up', icon: 'moon', of: ['been:land:*'], until: 'ship' },
  { id: 'launched', name: 'Launches', say: 'In a ship of their own', group: 'up', icon: 'ship', of: ['tally:launched'], until: 'ship' },
  { id: 'opened', name: 'Portals', say: 'Opened with their own gun', group: 'doors', icon: 'portal', of: ['tally:opened'], until: 'gun' },
  { id: 'doors', name: 'Blue doors', say: 'Gone through at a Bureau', group: 'doors', icon: 'door', of: ['tally:doors'], until: 'capital' },
  { id: 'brewed', name: 'Brews', say: 'Made for a portal gun', group: 'doors', icon: 'water', of: ['tally:brewed'], until: 'ship' },
  { id: 'met', name: 'Peoples', say: 'Met, out there', group: 'people', icon: 'friend', of: ['lore:people/*'], until: 'layover' },
  { id: 'errands', name: 'Errands', say: 'Run for Tilda', group: 'people', icon: 'basket', of: ['errands'] },
  { id: 'picked', name: 'Harvest', say: 'Handfuls picked at home', group: 'home', icon: 'trowel', of: ['tally:picked'] },
  { id: 'best', name: 'Bowling', say: 'Points in their best game', group: 'home', icon: 'ball', of: ['tally:best'] },
  { id: 'earned', name: 'Wages', say: 'Earned with honest work', group: 'money', icon: 'jobs', of: ['tally:earned'], money: true },
  { id: 'sold', name: 'Sales', say: 'Things sold to a Bureau', group: 'money', icon: 'coin', of: ['tally:sold'] },
  { id: 'skulks', name: 'Skulks', say: 'Looked in the eye', group: 'odd', icon: 'eye', of: ['tally:skulks'] },
  { id: 'finds', name: 'Finds', say: 'Left lying around by a season', group: 'odd', icon: 'sun', of: ['tally:finds'] },
]
/** How somebody does in each of them. */
export function numbers(s: Story): Map<string, number> {
  const been = beenTo(s)
  return new Map(RECORDS.map((r) => [r.id, sumOf(s, been, r.of)]))
}
/** Whether somebody may know what is counted there. */
export const toldOf = (s: Story, r: RecordOf, open: { id: string }[]) => heard(s, r.until, open)
