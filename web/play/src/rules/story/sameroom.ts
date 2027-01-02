/**
 * The last evening: the hall in Antarctica once more, with everybody in it. Rules and words only; what it looks like is in
 * game/places/sameroom.ts, and how it is meant is in docs/story.md, under "Two summits, one room". Nothing in here can be lost, nobody is
 * shown to be the one who broke the promise, and a lamp does not lock anything.
 */
import { ARRIVE } from '../places/hall'
import { HALL } from './assemblystop'
import { HARK, SPOT } from './assembly'
import type { Stop, Task } from './stops'
import type { Quest, Story } from './story'

export const ROOM = 'sameroom'
export const SAME_ROOM = { space: ROOM, site: ROOM } as const
/** How a watch is handed over, everywhere out there: whoever goes hums two notes, waits, and only lets go once they have been hummed back. */
export const TUNE = [293.7, 196, 392, 246.9, 293.7, 293.7, 196, 392, 440]
export const RELIEF = TUNE.slice(0, 2)
/** The rest of it. It is only four bars, and everybody stops before them. */
export const REST = [392, 329.6, 293.7, 246.9, 220, 196]
/** What is on the back of the receipt, in a small and very neat hand, under a line of music. */
export const OVERLEAF = 'For whoever comes to take over. Sing it to the end, and stay.'

export const lamp = (after: string[]): Quest => ({ id: 'lamp', chapter: 'The same room', name: 'Item one', after, from: HARK,
  say: 'There is one item on the agenda, and everybody has come for it.',
  hello: [
    '“Dear all concerned.” That one is yours. I have only borrowed it.',
    'They have all come, in ships, since no gate goes to your hall. I’m told that parking is a problem.',
    'Your neighbor is back. How she got over that fence is a long story, and I’d rather that she told it. Bring her, and what she has built. They’ll ask for it.',
  ],
  steps: [
    { say: `Take the tour to ${SPOT.name}`, on: ['visit:concern'], then: 'A line of ships is standing on the ice, parked terribly. Next to the house is a sled with something tall on it, under a sheet that says WET PAINT. The Office has carried its gate up out of the cellar, so that it can be the first one to be shut' },
    { say: 'Go into the hall', on: ['lamp:in'], then: 'On the front step Tilda stops, tuts, takes something gray out of your bag, and salts the ice' },
    { say: 'Everybody has brought a chair, and no two are alike. Go around the table with the large pot', on: ['lamp:soup'], many: 6, then: 'Nobody is asked who they are. The one who wants all of it shut says thank you, and is annoyed about it' },
    { say: 'Sit down. There is one item', on: ['lamp:item'], then: 'Every gate, on every world, tonight. But first everybody is to say what they have done with theirs' },
    { say: 'They begin with us. Listen to it', on: ['lamp:us'], then: 'All nine of them are standing. Nobody has asked them to' },
    { say: 'Somebody is standing in the door, with snow on his hat and a book under his arm. See what becomes of that', on: ['lamp:book'], then: 'It was only a village. He reads the name, and his voice isn’t charming when he does it. She lets him sit down' },
    { say: 'The clerk has taken off the sunglasses, and has a list as well. It is about you', on: ['lamp:you'], then: 'The clerk writes down both' },
    { say: 'Tilda asks you with her eyebrows, and waits. Put your portal gun on the table', on: ['lamp:gun'], then: 'Nobody picks it up. Ferren is looking at you' },
    { say: 'Ferren would like to ask you something', on: ['lamp:chairs'], then: 'They like you. That is what makes it so bad' },
    { say: 'It is a good argument, and nobody has a better one. Hear what the others say', on: ['lamp:paper'], then: 'Near midnight it is on one sheet of paper, with a lot crossed out. The pen has come around to you, and there is some room left at the bottom' },
    { say: 'Write one more line on the sheet', on: ['lamp:line'], then: 'The worlds vote. Two hundred and eleven for the paper, eighty-four for shutting them. Ferren was one of the eighty-four. There is a gap between the names now, about as wide as a name' },
    { say: 'The lamp has been in the window since you built the place. Light it', on: ['lamp:light'], then: 'It is lit. Somebody is home' },
    { say: 'Tilda holds out a shard from an old window, blue, to look through', on: ['lamp:glass'], then: 'Through it the sky is black, and far out in it is a thread of light, straight up, where a whole world has its lamps on. Then there is another. Somebody knocks' },
    { say: '“It’s lit,” calls Tilda. “You can come in!” Open the door for them', on: ['lamp:knock'], then: 'It is a child with one shoe, and behind it two tired people with a map. They were told to look for the lamp, and until just now there wasn’t one' },
    { say: 'You have had a sock in your pocket since the Layover. It is small, and has three heels', on: ['lamp:sock'], then: 'It fits' },
    { say: 'You are left with the piece of paper that was around its foot. You have one of those as well. You never turned it over', on: ['lamp:song'], then: 'It gets to the end, and it sounds like putting something down. Outside, the gate stops humming. You had long ago stopped hearing it' },
    { say: 'A small old one has gone straight to the stove, and it wants salt. Empty your pockets', on: ['lamp:salt'], then: '“That’s salt,” she says. Tilda doesn’t say anything. It is the loudest that you have ever heard anybody not say anything' },
    { say: 'It gets late, and then it gets early. Go around and put out the small lamps, and leave the one in the window', on: ['lamp:dark'], many: 4, then: 'It is four. Ferren is sitting by the stove, very straight, with their hands in their lap. “Would you mind,” they say, “waking me for breakfast?”' },
    { say: 'There is one line left on the sheet by the door', on: ['lamp:name'], then: 'You write your name on it' },
  ] })
/** And one morning somebody knocks at one's own front door, for once. Nothing says that they will. */
export const neighbors: Quest = { id: 'neighbors', chapter: 'The same room', name: 'From next door', after: ['lamp'], hush: true, say: 'Somebody has practiced this.', steps: [{ say: 'Say good morning', on: ['neighbors:morning'], then: 'There is one name on the list. It gets a tick' }] }

/** Somebody says something, one after the other. */
export type Said = [who: string, lines: string[]]
export const [FERREN, CLERK, TILDA, LORRIMER, KEEPER, CROSS, LONDON, WASHINGTON] = ['Ferren', 'The clerk', 'Tilda', 'Lorrimer', 'The keeper from the rainy inn', 'The one who was cross about the pillows', 'The clerk from London', 'The archivist from Washington']
/** Before anything begins: three who have come for somebody. They have come a long way up, and it is rather bright for them. */
export const FETCHED: Said[] = [
  ['Somebody from Nadir', ['Supper’s over. We thought that you’d gone with the others.', 'Your plate is still in the oven. We didn’t want to put it away.']],
  ['Lull', ['Is there a lot of traffic?']],
  ['Somebody from Nadir', ['No. We had a look. There isn’t any.']],
]
export const ITEM: Said[] = [
  [FERREN, ['There is one item. I’ll stand, if nobody minds.', 'Every gate, on every world. Tonight. Shut, and then they stay shut.', 'It has been done once before. It worked. I know what it cost.']],
  [HARK, ['I have listened to you since 1951, from in there. I would like to sit at the table for this one.', 'And I would like to ask that first everybody says what they have done with theirs.']],
]
export const US: Said[] = [
  [HARK, ['1951. Found a gate. Told nobody.', 'Eleven soldiers went through it before lunch. They were back for coffee. It was done again.', 'In this room nine people signed a sentence, and somebody at home had sent for her all the same. Which of them was it?']],
  [WASHINGTON, ['I asked at home. So did London, and Tokyo. In the end all of us had.', 'We each had an answer, in writing. It was the same one.', '“We kept our word. We came by road.”']],
  [HARK, [
    'And how did they know which road? It’s on the next page.',
    'I write everything down twice. The second copy goes to the worlds. That night it said that there was one that could be carried, that it worked, and in whose street.',
    'Somebody left it on a desk, for nine people to read. I wrote a very clear hand.',
    'It should have been read out before. I thought that it was not my place.',
  ]],
  [HARK, ['Then we took her out of a cellar and put her on a ship, and forgot to put it on the agenda.']],
  [TILDA, ['I had a chair, and I had soup. I’d like it written down that I didn’t want them.']],
]
export const BOOK: Said[] = [
  [KEEPER, ['You’re letting the cold in. Come in, then. And bring your book.', 'Read that one. Aloud.']],
  [LORRIMER, ['It’s only a village.']],
  [KEEPER, ['I know what it is.']],
]
/** What the clerk has on their list. Each line is there only if it has really been done. */
export const LIST: [quest: string, line: string][] = [
  ['lost', 'The Lost and Found. It was about a sock. Took both of them home.'],
  ['row', 'Rome. Went to see the show, and came back to tell the line how it was.'],
  ['dust', 'Mars. Wiped the dust off a machine that had been asleep for years.'],
  ['watch', 'The sun. Held a lever for somebody, so that they could sit down.'],
  ['census', 'Pluto. Asked who lives there, and wrote it down.'],
  ['downstairs', 'Hell. Handed in a complaint, politely.'],
  ['slow', 'A table next to a black hole. Brought back a spoon.'],
  ['river', 'A house by a river. Stood outside. Went home.'],
]
/** No more than these many of them, and the last ones, as nobody wants to hear all of it. */
const READ = 4
export const listOf = (s: Pick<Story, 'done'>) => LIST.filter(([q]) => s.done.includes(q)).slice(-READ).map(([, line]) => line)
export const FENCE = { ask: 'And the fence?', say: '“That was us.”', then: 'Did you ask anyone on this side?', no: '“No.”' }
export const ASKED: Said[] = [
  [TILDA, ['One person was holding it. By themselves. Did anyone ask them?']],
  [CLERK, ['I was to find out whether that’s the next army. I can tell you what this one did.', 'I can’t tell you what the next one will do. I don’t think that one can see that from a counter.']],
]
export const GUNS: Said[] = [[TILDA, ['There. That one goes where there’s a gate.', 'And that one goes wherever you’ve been. If somebody else picks it up, then it’s wherever they have.']]]
/** Ferren asks, and there is only one thing that one can say. */
export const CHAIRS: [ask: string, say: string][] = [
  ['Do you remember where I keep the chairs?', '“There was one behind the refrigerator.”'],
  ['Could you go there now?', '“Yes.”'],
  ['Even if I’ve changed the lock?', '“Yes.”'],
]
export const BREAKFAST: Said[] = [[FERREN, ['I see.', 'I was going to have you all over for breakfast.']]]
export const TALK: Said[] = [
  [CLERK, ['Shutting the gates won’t stop that one.']],
  [FERREN, ['No. But one has to have been somewhere. If there are no gates it’s ships, and ships are slow, and one sees them coming.', 'They’d have to get in once. I’d like to make that hard.']],
  [CROSS, ['We had about an hour. With the water. There isn’t a ship that’s there in an hour.', 'The pillows really were terrible. I’d go again.']],
  [KEEPER, ['What did one do when one still arrived on foot? One came to the same place as everybody else. Somebody had a light on.']],
]
/** What is on the sheet by midnight. */
export const PAPER = [
  'Each world has one gate, next to its old inn, out in the open. All the others are shut.',
  'If the lamp is lit, come in. If it’s out, knock, and wait.',
  'It is closed behind you.',
  'Nobody comes through with a weapon, and nobody is taken along who doesn’t want to come.',
  'Somebody from another world keeps the inn, and hears the complaints.',
]
/** And what one writes below that oneself. */
export const MINE = 'Where a lamp is lit, come as often as you like. Into somebody’s home you go when you’re invited, and an invitation is good for one visit.'
export const LOCK: [ask: string, say: string][] = [['That isn’t a lock.', '“No.”'], ['And if you don’t keep to it?', '“Then you complain. And not to me.”']]
export const SHANT: Said[] = [
  [FERREN, ['I shan’t. It’s a good paper.', 'It would say that I think it’ll be all right, and I don’t.']],
  [LONDON, ['I’m so sorry. “Next to its old inn.” But the bridge never came to us.', 'We haven’t got one.']],
  ['Somebody', ['Look around.', 'A stove, a long table, people on the benches. It belongs to nobody, and there’s a pot on.']],
  [WASHINGTON, ['Oh.']],
]
/** What one has in one's pockets, and which of them is salt. */
export const SALTS = ['From Paris', 'From the Andes', 'From Giza', 'The pink one that fizzes', 'The gray one, from the front step'] as const
export const SALT = SALTS.length - 1
export const ROTA = ['The cook, for the pot', 'Somebody with a stick, for the bread', 'Hark, for the stove', 'Ferren, midnight to four'] as const

/** Everything in there is looked after by the place itself. It only says where to go next. */
const own = (x: number, z: number): Task => ({ do: 'own', spot: [x, z], y: 4 })
export const SPOTS = { seat: [0, 13.2], window: [20.6, 11.9], door: [0, 23.4], stove: [-15, -9], sheet: [-9, 22.4], sock: [-9.6, 15.2] } as const
export const SAME_STOPS: Stop[] = [
  { on: { mark: 'concern' }, quest: 'lamp', name: HALL.name, say: 'More chairs this time', land: ARRIVE.land, look: ARRIVE.look, door: ARRIVE.door, props: [], folk: [], tasks: { 'visit:concern': { do: 'arrive' }, 'lamp:in': { do: 'own', spot: [0, 0], y: 999 } } },
  { on: { site: ROOM }, quest: 'lamp', name: 'The same room', say: 'More chairs this time', props: [], folk: [], tasks: {
    'lamp:soup': own(0, 2), ...Object.fromEntries(['item', 'us', 'you', 'gun', 'chairs', 'paper', 'line'].map((k) => [`lamp:${k}`, own(...SPOTS.seat)])),
    'lamp:book': own(...SPOTS.door), 'lamp:light': own(...SPOTS.window), 'lamp:glass': own(...SPOTS.window), 'lamp:knock': own(...SPOTS.door), 'lamp:sock': own(...SPOTS.sock), 'lamp:song': own(...SPOTS.sock),
    'lamp:salt': own(...SPOTS.stove), 'lamp:dark': own(0, 2), 'lamp:name': own(...SPOTS.sheet),
  } },
]
