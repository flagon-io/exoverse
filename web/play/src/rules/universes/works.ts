/**
 * The universes that can be visited before they are done: what each will be, what its sign says, and where its service door leads.
 * What stands there is in universes/<id>/inside.ts, and what all of them are made with in game/places/site.ts. How to add
 * one is in docs/worlds.md, "Under construction".
 */
export type WorksId = 'offkey' | 'checkout' | 'onfoot' | 'yours'
/** What one goes there for, once it is open. */
export type Purpose = 'game' | 'earth' | 'sight' | 'open'
export const PURPOSES: Record<Purpose, string> = { game: 'A game', earth: 'Another earth', sight: 'Something to see', open: 'Up to you' }
export type Works = {
  id: WorksId
  name: string
  say: string
  is: Purpose
  /** What is coming, in lines short enough for a sign. */
  coming: string[]
  by: string
  /** Whether anybody can get there. false: it is not in the menu, not in the sky and not on any chart, and the server hasn't heard of it. */
  ready: boolean
  /** When it opens: what was painted over, and what it says now. */
  dates: [...over: string[], now: string]
}
export const WORKS: Works[] = [
  {
    id: 'offkey', name: 'Offkey', say: 'A street of karaoke houses, half built. The curtain is on its way', is: 'game',
    coming: ['Karaoke, a whole street of it', 'Rooms for everybody, for your group,', 'or for whoever you invite'],
    by: 'Flagon, and four people with one ladder', ready: true, dates: ['Friday', 'Friday week', 'Spring', 'After lunch'],
  },
  {
    id: 'checkout', name: 'Late Checkout', say: 'A hotel whose corridors move. Please hold on to the wall', is: 'game',
    coming: ['A hunt in the dark', 'One looks for you, four of you hide,', 'and the way out is never where it was'],
    by: 'Flagon, and an electrician who would rather go home', ready: true, dates: ['Monday', 'Room 12', 'Before dark', 'When the lights stay on'],
  },
  {
    id: 'onfoot', name: 'Earth, on Foot', say: 'Everything as at home. Only the wheel never came up', is: 'earth',
    coming: ['Our whole earth, your street too,', 'only that nobody ever', 'invented the wheel'],
    by: 'Flagon. Deliveries take a while', ready: true, dates: ['1 April', '2 April', 'It is walking here', 'Soon, on foot'],
  },
  {
    id: 'yours', name: 'Your Idea Here', say: 'One level lot, with water, power and a blank sky', is: 'open',
    coming: ['A game, another earth,', 'or something nobody', 'has thought of yet'],
    by: 'You, if you like', ready: true, dates: ['Ask us', 'Ask them', 'Ask around', 'You tell us'],
  },
]
export const worksAt = (id: string | undefined): Works | undefined => WORKS.find((w) => w.id === id)
/** Shows the ones that aren't ready to whoever builds them: open the game, or the film studio, at worlds.localhost instead of 127.0.0.1. That name only ever means one's own computer. */
const BUILDER = globalThis.location?.hostname === 'worlds.localhost'
/** Those that one can get to. */
export const VISITED: Works[] = WORKS.filter((w) => w.ready || BUILDER)
export const isShut = (id: string) => WORKS.some((w) => w.id === id) && !VISITED.some((w) => w.id === id)
/** Where the service door leads: to the next one, from the last back to the first, and nowhere if there is no other. */
export function nextTo(id: WorksId): Works | null {
  const at = VISITED.findIndex((w) => w.id === id)
  const next = VISITED[(at + 1) % VISITED.length]
  return next && next.id !== id ? next : null
}
/** What the mailbox takes: from so many letters to so many, and so many ideas a day from everybody. The server goes by the same numbers. */
export const IDEA = { least: 3, most: 400, daily: 5 }
/** An idea without the blanks around it, or what is the matter with it. */
export function ideaOf(text: string): { text: string } | { wrong: string } {
  const clean = text.trim()
  const long = [...clean].length
  if (long < IDEA.least) return { wrong: 'That is a very short idea' }
  if (long > IDEA.most) return { wrong: `${long - IDEA.most} letters too many. The slot is narrow` }
  return { text: clean }
}
