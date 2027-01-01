/**
 * The story on this site. Its chapters and episodes, what each is about, how long it takes and what is still being written come out of the game: episodes.json is
 * written by `make content` from web/play/src/rules/story/episodes.ts, and nobody writes them here. So does what one gets, and in which episode. What is in here is only what the site says besides, about a chapter, and which color
 * one has from which episode on. docs/story.md says what must never be told here.
 */
import type { Door } from './doors'
import written from './episodes.json'

export type Got = { id: string; name: string; say: string }
type Told = { name: string; say: string; gets?: Got[]; soon?: true }
type Chapter = { name: string; say: string; side?: true; ready?: true; time?: string; episodes: Told[] }
/** still: its picture, out of public/film. all: what one gets for it is all the rest. */
const SAID: Record<string, { still?: string; all?: true; words: string }> = {
  Home: { still: 'home',
    words: 'You wake up on an ordinary day, and every screen in the house says LOOK OUTSIDE. Outside, something is odd about the air over your lawn. Then your neighbor Tilda shows you what nobody may know about: the only portal gun there is. She made it, and she keeps it on her belt until she knows who you are. She also has a stub of chalk that she can’t explain. Draw a door with it, go in after a sock, and come back: then she builds you a gun of your own.' },
  'The world': { still: 'capitol',
    words: 'It begins on your own street, where three spots have worn thin. Behind a closet in the Bureau stands a blue one, and it goes to Washington, Paris, Tokyo and Giza. You borrow the most important letter in the country, without asking, and follow it around the world and back in time. In Rome you hold a ticket for a seat that hasn’t been there for ages. The next day there is a black door in the wall of your lab. It leads nowhere. It makes room, for whatever you need, and you needed a seat. All of it ends in the snow of Antarctica, where nine countries that don’t trust each other have to put up one table, and agree on whether people can be trusted with a door into any room there is.' },
  'The moon': { still: 'apollo',
    words: 'You talk your way into a rocket, on a seat that is on nobody’s list, and borrow the crew’s brand-new rover before they have driven it. Up there lies a ship that came down hard, and nobody has asked whose it is. You bring it home in pieces and fix it with a trash can, a dryer hose and a lot of tape. From then on the way up is yours. Where the ship has torn the ground open lie three blue stones. Put them into a gate that nobody has used for ages, and it wakes up: the first blue door that is yours. In the lab you begin to grow the half that no door has ever had, the one that is alive. Last of all the tarpaulin comes off, and what is under it is much larger.' },
  'The neighbors': { still: 'saturn',
    words: 'Every planet around our sun, at its real size and in its real place, with something to do on it and somebody who has waited for company. And right after Venus, when you have only just cooled off, you pour something into the gate in your lab that you shouldn’t have. It turns red, you walk in all the same, and it goes to hell. They are thrilled. Past Mars there isn’t enough sunlight for the ship, so you go and find something better.' },
  'The stars': { still: 'trappiste',
    words: 'Other suns, a black hole with a diner next to it, whole galaxies. And in your own lab you begin to mix. Blue and yellow make green, a door that needs nothing at the other end. From then on you can walk into any room there is, and everybody would like a word with you. Around everything there is stands a fence, and one small bare footprint goes through it.' },
  'Next door': { still: 'sugarfall',
    words: 'Past the end of everything there are more of them. They come in all sizes: some are as vast as ours, and some are one small world with a sky around it and nothing else. One is a mall, one is made of candy, one isn’t finished, and one is our own earth, where nobody has ever thought of the wheel. And somewhere out there a great many people are waiting to talk about you.' },
  Exo: { all: true,
    words: 'Past the edge there was meant to be nothing. Somebody has kept the lights on anyway. One color goes there, and you will have made it yourself, at the very end of the chapter before. We won’t say what is there. Bring comfortable shoes.' },
  'On the side': { still: 'harbor',
    words: 'Nine short ones that the story doesn’t wait for. Each comes up when you are in the neighborhood, takes a few minutes, and is almost entirely true. Skip all of them, and you still get to the end. You would only never know what the chair was for.' },
}
/** The colors that one has from an episode on, as in lib/doors.ts. */
const GIVES: Record<string, Door['id'][]> = {
  'Chalk': ['chalk'],
  'Gate fifty-two': ['black'],
  'The ship': ['blue'],
  'Downstairs': ['red'],
  'Your own green': ['green'],
  'The wheel': ['purple'],
  'Do not descale': ['gold'],
}
export type Episode = Told & { unlocks?: Door['id'][] }
export const ACTS = (written as Chapter[]).map((a) => ({ ...a, ...SAID[a.name]!, episodes: a.episodes.map((e): Episode => ({ ...e, unlocks: GIVES[e.name] })) }))
export const EPISODES = ACTS.flatMap((a) => a.episodes)
/** Every color, in the order in which one gets them, and where. */
export const UNLOCKS = EPISODES.flatMap((e, i) => (e.unlocks ?? []).map((id) => ({ id, episode: e, no: i + 1 })))
/** What each of them does, in a few words. */
export const DOES: Partial<Record<Door['id'], string>> = {
  blue: 'Goes from gate to gate', chalk: 'Drawn on a wall. Leads to what got lost', black: 'Grows new rooms in your lab', red: 'Goes all the way down',
  green: 'Goes anywhere you have been', purple: 'Goes to any star you can see', gold: 'All six at once. Goes past the edge',
}
/** Every tool, vehicle and place of one's own, in the order in which one gets them. */
export const GETS = EPISODES.flatMap((e, i) => (e.gets ?? []).map((g) => ({ ...g, episode: e, no: i + 1 })))
/** Its picture in public/film. Most stand by themselves, with nothing behind them (web/play/tools/film/gear.ts). For these a view says more. */
const VIEWS: Record<string, string> = { lab: 'lab', ring: 'apollo', burner: 'fuel-metal', fold: 'fuel-frost', throat: 'fuel-oddium' }
export const pictureOf = (id: string) => ({ src: `/film/${VIEWS[id] ?? `gear-${id}`}.webp`, view: id in VIEWS })
