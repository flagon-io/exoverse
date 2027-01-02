/**
 * The notebook: what people have noticed, in their own words. Everybody is onto something and nobody sees the whole, so two pages that
 * belong together make an idea, and the player is the one who has it. Rules only; what it looks like is in Notebook.tsx.
 */
import { BUILT } from './journey'
import { past, type Story } from './story'

export type Page = { id: string; /** Who said it. */ who: string; /** What they have noticed, which is true. */ says: string; /** What they make of it, which is not. */ thinks: string; /** The quest that has to be behind one before it is in there. */ after: string; /** And what one has to have read for it, as in LEARN. */ read?: string }
export const PAGES: Page[] = [
  { id: 'hum', who: 'You', says: 'The large machine in the lab has no power, no water and no line out. And yet something in there hums, always the same note', thinks: 'Pipes. Please let it be pipes', after: 'bench' },
  { id: 'sing', who: 'Tilda', says: 'Every blue door hums, always the same note, and none of them ever stops', thinks: 'They are singing about her', after: 'bench' },
  { id: 'between', who: 'The clerk', says: 'A blue door touches nothing on the way. There are two ends and no middle', thinks: 'The middle was cut from the budget', after: 'bureau' },
  { id: 'table', who: 'The clerk', says: 'The blue timetable has a line without a destination', thinks: 'A printing error. It was reported eleven times', after: 'bureau' },
  { id: 'warm', who: 'Gus', says: 'There are three stops on the route where the mail comes out of the bag warm, and fillings hurt', thinks: 'The bag is getting old. So is Gus', after: 'lost' },
  { id: 'thin', who: 'The keeper', says: 'Things don’t get lost just anywhere. They fall through where the world is worn thin', thinks: 'Thieves, with very small hands', after: 'lost' },
  { id: 'pull', who: 'You', says: 'Two socks of a kind pull at each other, even through a wall', thinks: 'Static', after: 'lost' },
  { id: 'edge', who: 'The mechanic', says: 'Every ship that sets out for the edge of everything comes in here for repairs, from the other side. Not one has ever arrived', thinks: 'Bad pilots', after: 'weekend' },
  { id: 'logbook', who: 'The captain', says: 'Full speed, straight ahead, for nine years by our clock, and 317 by everybody else’s. Still not there, and this morning we passed the same rest stop again', thinks: 'They must have opened a second one', after: 'weekend' },
  { id: 'photo', who: 'Gus', says: 'There is a photo of the day the Bureau opened, in 1951. The clerk in it is the clerk', thinks: 'It runs in the family. So does the moustache', after: 'capital' },
  { id: 'nine', who: 'The clerk', says: 'Nine copies, and everybody who has one was sure that it is the first. Nobody has ever asked what it is a copy of', thinks: 'Something very important, with a seal', after: 'hall' },
  { id: 'held', who: 'Somebody in line', says: 'Whoever has a number in their hand is waiting for something', thinks: 'The show is a little late', after: 'borrowed' },
  { id: 'rent', who: 'Tilda', says: 'She has taken that gate apart more often than anybody, and never found a screw. The number on it is in no alphabet', thinks: 'The lowest bidder', after: 'scrap' },
  { id: 'address', who: 'Gus', says: 'Now and then there is a letter for an address that no map has. It never comes back', thinks: 'The sorting machine is broken', after: 'lost' },
  { id: 'lamps', who: 'Moreth Vane', says: 'We put out nine lamps, to save the oil for somebody who needed it. When we lit them again, nobody answered', thinks: 'It was us. We put out the lamps', after: 'weekend', read: 'note/lamps' },
  { id: 'wood', who: 'A plaque on Karst', says: 'We opened a portal for the wood. We asked first, and nobody said no', thinks: 'So there was nobody', after: 'weekend', read: 'note/karst' },
  { id: 'corners', who: 'Gus', says: 'Somebody near Florence drew the spots on the sun, every day for five weeks, in the summer of 1612. One of them has corners', thinks: 'It was the lens. They were new at it', after: 'capital' },
  { id: 'waved', who: 'Dame Audley', says: 'Early summer, 1612 of theirs. One of them is drawing us. Everybody is on the wall and waves', thinks: 'He got into trouble later. It was our waving', after: 'watch' },
  // both come with the room in Antarctica and its headset, which are turned on together
  ...(BUILT.concern && BUILT.headset ? [{ id: 'round', who: 'Gus', says: 'Whoever interprets at large meetings always answers on the same warm paper. And one letter, for everybody on earth, never came', thinks: 'They are shy. Or it is the postage', after: 'concern' }, { id: 'minutes', who: 'Hark', says: 'On this desk are the minutes of every large meeting on earth. Nobody has asked for them', thinks: 'It was somebody else’s desk before. They left in the middle of a letter', after: 'tune' }] : []),
]
export type Idea = { id: string; of: [string, string]; name: string; /** What one makes of the two. */ say: string }
export const IDEAS: Idea[] = [
  { id: 'waving', of: ['corners', 'waved'], name: 'He drew them, and no arms', say: 'They were waving. He thought that it was a flicker, and wrote down the spot. And what he got into trouble for was that the earth goes around, and not them. Somebody could tell them that.' },
  { id: 'hungry', of: ['hum', 'sing'], name: 'It is not pipes', say: 'What hums is the blue gate that one steps through. It needs nobody. The machine under the tarpaulin does: power, water, and a line out' },
  { id: 'spots', of: ['warm', 'thin'], name: 'Thin spots', say: 'Where the mail gets warm, the world is worn thin, and something comes through. There are three of them around here, and you know somebody who walks past them every day' },
  { id: 'line', of: ['between', 'pull'], name: 'A line without a middle', say: 'It takes no hose and no cable. Two ends of a kind are enough: one out there, one at home. Whatever goes in here comes out there' },
  { id: 'nowhere', of: ['table', 'address'], name: 'A place with no name', say: 'A line leads there, and mail gets there. So it is a place, and it has an address. Now you only need something to dial it with' },
  { id: 'theirs', of: ['photo', 'rent'], name: 'Whose visitors', say: 'Somebody who does not get older, and a gate that nobody here has made. The Office has the stationery. It does not have the doors. So who does? And what would somebody like that want at a counter?' },
  { id: 'slip', of: ['nine', 'held'], name: 'What one gets at a coat check', say: 'Something is held. There is a number, a charge for every day, and one is asked to call for it. That is no treasure, and no law, and no prayer. Somebody has left something behind, and for a very long time the whole world has been keeping the slip' },
  ...(BUILT.concern && BUILT.headset ? [{ id: 'kept', of: ['round', 'minutes'], name: 'It isn’t lost', say: 'The interpreter in the snow is the one at this counter. Whoever wanted to write to all of us sat at the same desk. So the letter that never came isn’t lost. Somebody has it, and doesn’t dare to send it' } as Idea] : []),
  { id: 'winter', of: ['lamps', 'wood'], name: 'The same winter', say: 'Both of them are telling the truth. One of them asked, and the others would have answered, and had put out the lamps so that somebody could live. It was the same week, and the same nine villages in between' },
  { id: 'bends', of: ['edge', 'logbook'], name: 'It is a fence', say: 'They all flew straight, and none of them got lost. Something out there turns them around, one like the other, and has never hurt anybody. Nature is not that polite. Somebody has put up a fence' },
]
/** What is written in it by now. */
export const pages = (s: Story) => (s.begun ? PAGES.filter((p) => past(s, p.after) && (!p.read || !!s.lore[p.read])) : [])
/** What two pages make together, whether one had that idea before or not. */
export const ideaOf = (a: string, b: string) => IDEAS.find(({ of }) => a !== b && of.includes(a) && of.includes(b)) ?? null
/** The idea that comes of pinning two pages to each other, if it is a new one, and one has both. */
export function pin(s: Story, a: string, b: string): Idea | null {
  const [idea, all] = [ideaOf(a, b), pages(s)]
  return idea && !s.ideas.includes(idea.id) && idea.of.every((id) => all.some((p) => p.id === id)) ? idea : null
}
/** An idea that could be had right now, for whoever has looked at it for too long. The ones the story waits for come first. */
export function nearly(s: Story, waits: (what: string) => boolean): Idea | null {
  const all = IDEAS.filter((i) => pin(s, ...i.of))
  return all.find((i) => waits(`idea:${i.id}`)) ?? all[0] ?? null
}
const DRY = ['No. They have nothing to say to each other', 'You look at both for a while. They look back', 'That would explain everything, if it were true', 'A string between two pages. It looks like progress', 'One of them seems embarrassed']
/** What there is to say about two pages that don't belong together. The same two always get the same. */
export const remark = (a: string, b: string) => DRY[[...a, ...b].reduce((n, c) => n + c.charCodeAt(0), 0) % DRY.length]
