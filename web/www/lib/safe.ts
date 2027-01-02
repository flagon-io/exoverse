/**
 * What the site says to whoever hasn't asked for more: the same chapters, places and people, without what one would rather find out. It has to be good to read by
 * itself, so nothing is blacked out and nothing says that it is a secret. Safe is how it begins: an ordinary day, screens that say LOOK OUTSIDE, a neighbor with a
 * portal gun, the real earth, and that one gets a long way past it. Who is out there, what the colors do, where things come from and how it ends is not
 * (docs/story.md, docs/progression.md). ui/spoil.tsx has the button. test/spoilers.test.mts reads every page as it comes from the server.
 */
export const CHAPTERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven']
/** A chapter, as a button says it. */
export const ch = (n: number) => (n > 6 ? 'the end' : `chapter ${CHAPTERS[n - 1]}`)

type Line = { name?: string; say?: string }
/** By the name that the chapter has in the game. words: instead of what lib/story.ts says. */
export const ACTS: Record<string, Line & { words: string; still?: string }> = {
  Home: { words: 'You wake up on an ordinary day, and every screen in the house says LOOK OUTSIDE. Outside, something is odd about the air over your lawn. Then your neighbor Tilda shows you what nobody may know about: the only portal gun there is. She keeps it on her belt until she knows who you are. By the end of the chapter you have one of your own.' },
  'The world': { words: 'It begins on your own street, where a few things don’t add up. Then it gets larger: Washington, Paris, Tokyo, Rome, and the real buildings in their real places. You borrow the most important letter in the country, without asking, and follow it once around the world.' },
  'The moon': { words: 'You talk your way into a rocket, on a seat that is on nobody’s list. Tower, countdown, stages, silence, and then you stand there. The first footprints are where they were left. From here on the way up is yours.' },
  'The neighbors': { say: 'Eight planets, and one that is still upset.', words: 'Every planet around our sun, at its real size and in its real place, with something to do on it. Machines that were told ninety days and are still at it. A sunset that you can walk along with. And one thing that you do in between, although you know better.' },
  'The stars': { words: 'Other suns, at their real distance, and an engine that folds the way between them. A black hole, from closer than feels right. Whole galaxies. In your lab at home something works that has never worked before.' },
  'Next door': { name: 'Further', say: 'You thought that this was all of it.', still: 'fuel-frost', words: 'You have been to the end of everything. It turns out that you have been to the end of one thing.' },
  Exo: { name: 'The last one', say: 'Bring comfortable shoes.', words: 'It is short, and it is what all the others were for. We know what is in it. We would like you to have that day yourself.' },
  'On the side': { still: undefined, words: 'Nine short ones that the story doesn’t wait for. Each comes up when you are in the neighborhood, takes a few minutes, and is almost entirely true. Skip all of them, and you still get to the end.' },
}
/** Only the episodes whose name or line gives something away. */
export const EPISODES: Record<string, Line> = {
  'Lost and Found': { name: 'The other one' },
  'The good buildings': { say: 'There is a counter, and there is something behind the counter.' },
  'The ship': { name: 'A long scratch', say: 'Something has been dragged across here. Or it has landed.' },
  'The Layover': { name: 'Coffee, black', say: 'You are not the first one here.' },
  'Downstairs': { name: 'A bad idea', say: 'You know better. You do it anyway.' },
  'Still lit': { name: 'Dear diary', say: 'Somebody has kept a very long one.' },
  'A smaller trash can': { name: 'Not far enough', say: 'It fits inside the first one.' },
  'Your own green': { name: 'Nearly right', say: 'You have mixed this before. This time you know what was missing.' },
  'The slow table': { name: 'Late', say: 'Your tea is getting cold. It has been for years.' },
  'The end of the road': { say: 'Two people have noticed something, and never met.' },
  'The dark in between': { name: 'Dark', say: 'Bring somebody you like.' },
  'The mall of all of them': { name: 'The wrong map', say: 'It says where everything was last week.' },
  'Everybody is candy': { name: 'Dinner', say: 'You are not getting out of it.' },
  'The First Draft': { name: 'Notes in pencil', say: 'Somebody would like an opinion.' },
  'Earth, on foot': { name: 'Home, the long way', say: 'It is all where it should be, and it takes much longer.' },
  'The wrong door': { name: 'A dirty glass', say: 'You should have rinsed it.' },
  Upstairs: { name: 'Ring twice', say: 'An old house, and a great many names at the door.' },
  'Two doors that should have stayed shut': { name: 'Twice' },
  'Do not descale': { name: 'A note to yourself' },
  Allhours: { name: 'Not on the map', say: 'That is how you know that you are there.' },
  'Everybody knows this one': { name: 'One song', say: 'You will have it in your head for a week.' },
  'The same room': { name: 'More chairs' },
}
/** What one gets, before one knows what it is. */
export const GETS: Record<string, { name: string; say: string }> = {
  cutter: { name: 'Something that cuts', say: 'It is only borrowed' }, lab: { name: 'A place of your own', say: 'You will want a door with a lock' }, gun: { name: 'Your own portal gun', say: 'There are two of them now' },
  ship: { name: 'Something that flies', say: 'Mostly' }, jetpack: { name: 'Something for your back', say: 'Mind the gutter' }, blaster: { name: 'Something hot', say: 'Point it at something else' },
  ring: { name: 'Something for the lab', say: 'It needs a high ceiling' }, burner: { name: 'More of the same', say: 'It is the second one that counts' }, fold: { name: 'Something that gets hot', say: 'It used to be for shirts' },
  camp: { name: 'Something that folds up', say: 'You can sleep in it' }, throat: { name: 'Something for the kitchen', say: 'It is not for the kitchen' },
}
/** Every color, before one knows which. */
export const COLORS: Record<string, string> = { blue: 'The first', black: 'The second', red: 'The third', green: 'The fourth', purple: 'The fifth', gold: 'The last' }

/** Places. chapter: when one gets there. line: on its own page. Those that aren’t here are no secret. */
export const PLACES: Record<string, { chapter: number; how: string; name: string; words: string }> = {
  tycho: { chapter: 3, how: 'On the moon, to the south', name: 'Tycho', words: 'The brightest crater there is.' },
  capitol: { chapter: 2, how: 'By closet', name: 'Two hundred capitals', words: 'One for every state and nearly every country.' },
  trappiste: { chapter: 5, how: '40 light years', name: 'TRAPPIST-1e', words: 'Its sisters pass by in the sky, larger than our moon. You are not the first one who stopped to look.' },
  umbra: { chapter: 4, how: 'Not at noon', name: 'Too warm for that', words: 'Nobody can stand there. You have it from everybody but those who do.' },
  layover: { chapter: 3, how: 'Around the back', name: 'Open late', words: 'From home you only ever see the one side.' },
  dunes: { chapter: 5, how: 'Two suns to the left', name: 'Bring a hat', words: 'And one for your other shadow.' },
  thursday: { chapter: 5, how: 'Any evening', name: 'You are just in time', words: 'Bring something to give away.' },
  laststop: { chapter: 5, how: '26,000 light years, then breakfast', name: 'It is on your way', words: 'Everything there is on its way.' },
  vesper: { chapter: 5, how: 'Follow the lamps', name: 'A long evening', words: 'Don’t wait up.' },
  plaza: { chapter: 6, how: 'Exit left', name: 'Mind the signs', words: 'The pin on the map is in four places.' },
  draft: { chapter: 6, how: 'Follow the pencil lines', name: 'Not quite done', words: 'Somebody is at it. Don’t lean on anything.' },
  sugarfall: { chapter: 6, how: 'Bring a toothbrush', name: 'Mind your manners', words: 'And don’t say what you had for dessert.' },
  lostfound: { chapter: 1, how: 'Behind the counter', name: 'Take a number', words: 'You were looking for a sock, weren’t you?' },
  downstairs: { chapter: 4, how: 'Mind the step', name: 'Please hold', words: 'You are important to them.' },
}
/** Whoever one gets to know, by who they are from a few steps away. */
export const WHO: Record<string, { chapter: number; name: string; does: string }> = {
  mechanic: { chapter: 3, name: 'Somebody with a wrench', does: 'Has seen a great many repairs, and yours' }, keeper: { chapter: 1, name: 'Somebody at a counter', does: 'You will need a form' },
  cook: { chapter: 3, name: 'Somebody with a pot', does: 'Would rather not discuss the menu' }, dolores: { chapter: 5, name: 'Somebody on the late shift', does: 'It is a very late one' },
  dame: { chapter: 4, name: 'Somebody at a gate', does: 'You are not dressed for it' }, wick: { chapter: 4, name: 'Somebody who does nights', does: 'The relief went for milk in 1741' },
  waiter: { chapter: 5, name: 'Somebody who counts', does: 'Out loud, whoever is listening' },
}
