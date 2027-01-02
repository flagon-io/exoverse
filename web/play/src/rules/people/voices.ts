/**
 * Who tells one about a quest, and how it gets to one's ears. Somebody who can be met is met: until then the quest says where to go, and what
 * they have to say is said there and nowhere else. Everything else is a thing that one has along, and looks like that thing.
 * That somebody has heard it is kept as the beginning of the quest: `hear:x` (see tell in story.ts, and the same in internal/story).
 * Nobody gets stuck on it: whoever does what is asked for without having asked has begun it as well.
 */
import { CLERK } from '../story/journey'
import { open, past, type Quest, type Story, TILDA } from '../story/story'

/** met: face to face. here: they walk next to one just then. ear: Tilda, in the hearing aid that one got for head office. The others are things that say it wherever one is. */
export type Voice = 'met' | 'here' | 'ear' | 'page' | 'telegram' | 'phone' | 'radio'
/** Whoever would have to be flown back to for a line or two sends it after one instead, and so does whoever is on the other side of something. */
const BY: Record<string, Voice> = {
  burglary: 'ear', shadow: 'ear', lenses: 'ear', hall: 'telegram', tower: 'telegram', seconds: 'phone', copy: 'telegram', row: 'telegram', borrowed: 'telegram',
  souvenir: 'telegram', hands: 'telegram', orange: 'telegram', concern: 'telegram', pin: 'telegram', census: 'telegram',
  opening: 'phone', mess: 'phone', wreck: 'radio', tune: 'radio', hello: 'radio', chair: 'radio', watch: 'here',
}
/** Whoever can be met, and where, for the list. */
export const PEOPLE: Record<string, { go: string; at: string }> = {
  [TILDA]: { go: 'Go and see Tilda', at: 'She is at yours, outside, in front of the house' },
  [CLERK]: { go: 'Go and see the clerk', at: 'Any gas station will do: the door behind the coolers, and down' },
}
export const giver = (q: Quest) => q.from ?? TILDA
export const voiceOf = (q: Quest): Voice => BY[q.id] ?? (PEOPLE[giver(q)] ? 'met' : 'page')
/** What says it, for the name over what is said. */
export const saidBy = (q: Quest) => { const by = voiceOf(q); return by === 'telegram' ? `Telegram from ${giver(q).replace(/^The /, 'the ')}` : by === 'ear' ? `${giver(q)}, in your ear` : by === 'phone' || by === 'radio' ? `${giver(q)}, on the ${by}` : giver(q) }
/** Whether somebody has yet to hear what a quest is about. Once Tilda is gone nobody waits for her. */
export const unheard = (s: Story, q: Quest) => !!q.hello && !s.at[q.id] && !past(s, q.id) && !(giver(q) === TILDA && past(s, 'weekend'))
/** What there is to hear right now, by how one gets to hear it. */
export const news = (s: Story, ...by: Voice[]) => open(s).filter((q) => unheard(s, q) && by.includes(voiceOf(q)))
/** What somebody has to say to one's face. */
export const waitsFor = (s: Story, who: string) => news(s, 'met').filter((q) => giver(q) === who)
/** Where a quest sends one before it begins, or null once one knows what it is about. */
export const goTo = (s: Story, q: Quest) => (unheard(s, q) && voiceOf(q) === 'met' ? `${PEOPLE[giver(q)].go}. ${PEOPLE[giver(q)].at}` : null)
