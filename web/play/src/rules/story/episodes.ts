/**
 * The whole story from above: every episode there is, in order, and those that are still being written. A quest belongs to the episode
 * that its chapter names. docs/progression.md says what happens in each.
 */
import { BUILT } from './journey'
import { open, past, type Quest, QUESTS, type Story } from './story'

/** A tool, or a vehicle, or a place of one's own: what one has from an episode on, and what it is for. Only what changes what one can do, and never a color: those are on the site, in lib/story.ts. */
export type Got = { id: string; name: string; say: string }
export type Episode = { name: string; /** What it is about, without giving anything away. */ say: string; /** What one has once it is over. */ gets?: Got[]; /** Still being written. */ soon?: true }
/** The seven acts, and what lies beside them: side is what nobody needs for the end, and it has the last numbers. */
export const ACTS: { name: string; say: string; side?: true; /** How long what can be played of it takes, for somebody who looks around a little. */ time?: string; /** Played from beginning to end, and found good. The others can be played, and say that they are still being worked on. */ ready?: true; episodes: Episode[] }[] = [
  { name: 'Home', ready: true, time: 'about half an hour', say: 'It is only a house. It has always been only a house.', episodes: [
    { name: 'An ordinary day', say: 'Dishes, laundry, trash. Nothing happens. That is how it starts.' },
    { name: 'Unstable connection', say: 'One sock too many, and a router with manners.' },
    { name: 'The leaf blower', say: 'Something has emptied itself onto your lawn. You still have to rake it.', gets: [{ id: 'cutter', name: 'The cutter', say: 'Takes stones and plants apart, for everything you build' }, { id: 'lab', name: 'A lab of your own', say: 'Larger than your house, and not under it' }] },
    { name: 'Tourist information', say: 'Every gas station has a door behind the coolers that says STAFF ONLY. Nobody has ever asked what the staff does in there.' },
    { name: 'Lost and Found', say: 'Where socks go, and how to follow one.' },
    { name: 'Two of a kind', say: 'Until lunch there was one of these.', gets: [{ id: 'gun', name: 'Your own portal gun', say: 'Tilda builds it for you. It shoots blue, to every place that has stamped your hand' }] },
  ] },
  { name: 'The world', time: 'about 6 hours', say: 'It is closer than it looks. All of it.', episodes: [
    { name: 'Thin spots', say: 'Everybody has noticed something. Nobody has noticed all of it.' },
    { name: 'The good buildings', say: 'Every blue door leads to one place first.' },
    { name: 'A very polite burglary', say: 'Nobody is stealing anything. It is a loan, with a hat.' },
    { name: 'Four opinions', say: 'Three of them are enough.' },
    { name: 'The tower that stayed', say: 'It was only meant to be there for a while. Who isn’t?' },
    { name: 'The bottom of the harbor', say: 'They always gave back a lovely copy.', ...(BUILT.alexandria ? {} : { soon: true }) },
    { name: 'Two stolen seconds', say: 'Somebody has been at the clock.' },
    { name: 'The copy', say: 'An apology, in person, a long way off.' },
    { name: 'Gate fifty-two', say: 'A long line, and only one person in it.' },
    { name: 'The souvenir', say: 'Some things are not for taking home.' },
    { name: 'Hands', say: 'Bring a small light.', ...(BUILT.cave ? {} : { soon: true }) },
    { name: 'One orange', say: 'How to peel an opera.' },
    { name: 'To whom it may concern', say: 'Nine places, one table in pieces, and nobody wants to go second.', ...(BUILT.concern ? {} : { soon: true }) },
    { name: 'The last pin', say: 'It is not on the map. It is next to the map.' },
  ] },
  { name: 'The moon', time: 'about 7 hours, over a few days', say: 'One small step, and then a great many ordinary ones.', episodes: [
    { name: 'Somebody else’s rocket', say: 'A seat that is on nobody’s list.', ...(BUILT.launch ? {} : { soon: true }) },
    { name: 'The ship', say: 'It lies on its side on the moon, and nobody has asked for it back.', gets: [{ id: 'ship', name: 'The ship', say: 'To the moon, Venus and Mars, on sunlight' }, { id: 'jetpack', name: 'The jetpack', say: 'Straight up, and over your neighbor’s roof' }] },
    { name: 'Something alive', say: 'Half of a door has to be grown. The other half has opinions.' },
    { name: 'Miles and miles', say: 'A car with a fender out of paper, and the best view of any golf course.' },
    { name: 'The car nobody could find', say: 'Forty years in the same parking spot.' },
    { name: 'The wrong side', say: 'It is quiet there. That is the point.' },
    { name: 'The Layover', say: 'The last clean restroom before everything.', gets: [{ id: 'blaster', name: 'A blaster', say: 'Somebody left it behind. It gets hot' }] },
    { name: 'The lab', say: 'The tarpaulin comes off.', gets: [{ id: 'ring', name: 'A gate in your lab', say: 'It stays open. You walk to the moon, and back for lunch' }] },
  ] },
  { name: 'The neighbors', time: 'about 4 hours', say: 'Eight planets, and one that is still upset.', episodes: [
    { name: 'Full of robots', say: 'Somebody should look in on them.' },
    { name: 'The oven', say: 'Bring nothing that melts.' },
    { name: 'Downstairs', say: 'It is hell, and they are very happy to have you. Fill this in.' },
    { name: 'A smaller trash can', say: 'It fits inside the first one.', gets: [{ id: 'burner', name: 'A second burner', say: 'Your ship reaches every planet around our sun' }] },
    { name: 'Walking with the evening', say: 'A sunset, for as long as you like.' },
    { name: 'Still lit', say: 'Somebody on the sun has kept a very long diary.' },
    { name: 'All the way down', say: 'There is no floor.' },
    { name: 'Under the ice', say: 'There is an ocean. There might be a landlord.', soon: true },
    { name: 'Still a planet', say: 'A form has come back nine times.' },
    { name: 'Fifty-five hellos', say: 'The farthest thing that anybody ever threw.' },
  ] },
  { name: 'The stars', time: 'about 4 hours', say: 'You are the smartest person in the room. All rooms.', episodes: [
    { name: 'Creases', say: 'The next star does not come any closer by itself. Usually.', gets: [{ id: 'fold', name: 'An ironing press for space', say: 'Your ship reaches every star in our galaxy' }] },
    { name: 'Your own green', say: 'A door that needs nothing at the other end. There has never been one.' },
    { name: 'A second front door', say: 'Somewhere to come back to, a few light years off.', gets: [{ id: 'camp', name: 'A home in a suitcase', say: 'Put it up on any world you like' }] },
    { name: 'The pillars', say: 'It is all dust, until you look at it properly.' },
    { name: 'The slow table', say: 'Your tea is getting cold. It has been for years.' },
    { name: 'The wheel', say: 'It still turns.', gets: [{ id: 'throat', name: 'A bottomless funnel', say: 'Your ship reaches other galaxies' }] },
    { name: 'The end of the road', say: 'Straight ahead. You can’t miss it.' },
  ] },
  { name: 'Next door', say: 'Ours is not the only one. It is not even the largest.', episodes: [
    { name: 'The dark in between', say: 'Outside of everything there is one thing. It has a name.', soon: true },
    { name: 'The mall of all of them', say: 'It has every shop there is, and one map. The map is wrong.', soon: true },
    { name: 'Everybody is candy', say: 'They have never had a visitor. Do not ask about lunch.', soon: true },
    { name: 'The First Draft', say: 'Somebody is still drawing it. They would like an opinion.', soon: true },
    { name: 'Earth, on foot', say: 'It is all there, except that nobody ever thought of the wheel.', soon: true },
    { name: 'The wrong door', say: 'One day there is red in the green.', ...(BUILT.ward ? {} : { soon: true }) },
    { name: 'Upstairs', say: 'An old house on a mountain. Everybody in it was made up.', soon: true },
    { name: 'A fair contest', say: 'A hammer, a hall of ice, and a cat that weighs too much.', soon: true },
    { name: 'Two doors that should have stayed shut', say: 'You had a perfectly good reason, each time.', soon: true },
    { name: 'Next, please', say: 'A chair has been kept free.', ...(BUILT.fallow ? {} : { soon: true }) },
    { name: 'Do not descale', say: 'There is a note on the machine, in your own handwriting. You have never written it.', ...(BUILT.fallow ? {} : { soon: true }) },
  ] },
  { name: 'Exo', say: 'Whatever you brought, it will not help. Come in.', episodes: [
    { name: 'Allhours', say: 'It is on no chart. That is how you know you are there.', ...(BUILT.fallow ? {} : { soon: true }) },
    { name: 'Everybody knows this one', say: 'One song, a whole city, and nobody who goes home.', ...(BUILT.fallow ? {} : { soon: true }) },
    { name: 'After you', say: 'It is only polite.', ...(BUILT.fallow ? {} : { soon: true }) },
    { name: 'The same room', say: 'More chairs this time.' },
  ] },
  { name: 'On the side', side: true, time: 'a few minutes each', say: 'Nobody needs any of this. That is the best thing about it.', episodes: [
    { name: 'The pointy bit', say: 'How to win a race with something up your sleeve.' },
    { name: 'Size 879', say: 'A pair of shoes for somebody who won’t come to the door.' },
    { name: 'Bus number 78', say: 'It was late. Then it was very nearly early.' },
    { name: 'Still wet', say: 'Everybody has an opinion, and one of them has a brush.' },
    { name: 'The family photo', say: 'Four people, a plastic bag, and a lot of sun.' },
    { name: 'At the same time', say: 'A hammer and a feather. Place your bets.' },
    { name: 'Many happy returns', say: 'A party of one, a long way off.' },
    { name: 'Sorry again', say: 'You are forgiven. Same time next week.' },
    { name: 'Nice', say: 'Sit down. That is all of it.' },
  ] },
]
/** What a chapter is called, by where it stands. */
export const chapterName = (k: number) => ACTS[k].side ? 'Whenever you like' : `Chapter ${['one', 'two', 'three', 'four', 'five', 'six', 'seven'][k]}`
export const EPISODES = ACTS.flatMap((a) => a.episodes)
/** Those that lead to the end. */
export const MAIN = ACTS.filter((a) => !a.side).flatMap((a) => a.episodes)
export const questsOf = (e: Episode): Quest[] => QUESTS.filter((q) => q.chapter === e.name)
/** The number of the episode that a chapter is, from 1, or nothing for errands. */
export const numberOf = (chapter: string) => EPISODES.findIndex((e) => e.name === chapter) + 1 || null
export const over = (s: Story, e: Episode) => { const all = questsOf(e).filter((q) => !q.soon && (!q.hush || past(s, q.id) || !!s.at[q.id])); return all.length > 0 && all.every((q) => past(s, q.id)) }
/** The chapter of the story that an episode is part of, by its number. */
export const actOf = (episode: number) => ACTS.find((a) => a.episodes.includes(EPISODES[episode - 1]))
/** Whether an episode is in a chapter that is still being worked on. */
export const rough = (episode: number) => !actOf(episode)?.ready
/** Which episode somebody is in: that of the first thing there is to do, or else the first that isn't over. What nobody needs to go on never counts. */
export function episodeOf(s: Story): number {
  const at = open(s).filter((q) => !q.spare).map((q) => numberOf(q.chapter)).find((n) => n && n <= MAIN.length)
  return at ?? (MAIN.findIndex((e) => !over(s, e)) + 1 || MAIN.length)
}
