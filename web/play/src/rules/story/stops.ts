/**
 * Where the story stops on its way outward: what stands there, who is there, and what one does for each step of a quest (journey.ts).
 * Rules only, in the frame of a landmark or a landing site, in feet: x to the right, z to the front. What it looks like is in
 * game/stops.ts.
 */
import type { Looks } from '../people/looks'
import { ASIDE_STOPS } from './asidestops'
import { HALL } from './assemblystop'
import { DOWNSTOP } from './downstop'
import { eightyStops } from './eightystop'
import { ENCORE_STOPS } from './encore'
import { SAME_STOPS } from './sameroom'
import { WARD_STOP } from './wardstop'
import { HUNT } from './huntstops'
import { CASTLE_STOP } from './officestop'
import { BENCH, HERS, SECOND } from '../places/eiffel'
import { at as spot, DEEP, FLOOR, GATES as ARCHES, roman, SEATS } from '../places/colosseum'
import { BUILT } from './journey'
import { MAROS } from './cavestop'
import { PHAROS } from './pharosstop'
import { GUARD, GLASS_MIX, FUNNEL_RED } from '../lab/labstop'
import type { Mark } from '../earth/landmarks'
import { PAD } from './launchstop'
import type { Point } from '../home/plan'
import { open, past, rode, type Quest, stepOf, type Story } from './story'

export type Kind = 'case' | 'lamp' | 'cap' | 'telescope' | 'cabinet' | 'returns' | 'tag' | 'radio' | 'pennies' | 'penny' | 'plate' | 'cut' | 'stone' | 'square' | 'tall' | 'long' | 'book' | 'chimes' | 'peel' | 'table' | 'desk' | 'map' | 'fender' | 'mirror' | 'dish' | 'bolt' | 'form' | 'winch' | 'trunk' | 'spot' | 'plaque' | 'item' | 'keypad' | 'button' | 'shaft' | 'slip' | 'warmer' | 'clock' | 'glasses' | 'box' | 'patch' | 'pair' | 'prints' | 'reader' | 'swipe' | 'here' | 'page' | 'blue'
export type Prop = { id: string; kind: Kind; x: number; z: number; /** The floor it stands on, over the ground of the place or under it, where that isn't simply the ground. */ y?: number; /** Degrees clockwise, from looking to the front. */ turn?: number; /** What it is called. */ name: string; /** Letters on it. */ word?: string; /** Only there from the step that asks for this on, and until the one that asks for that is done. */ from?: string; until?: string }
export type Folk = { id: string; name: string; x: number; z: number; y?: number; /** Who it is: somebody from here, by a number, or somebody from elsewhere. Or the one whom everybody knows by then. */ who: number | 'tilda' | { shape: string; skin: string; cloth: string; /** What they are among their own, where that shows: a guard has a cap and a badge. */ kind?: string }; /** What somebody from here has on for their work, instead of what they would wear. */ wears?: Partial<Looks>; /** The color of their gloves, over long sleeves. */ gloves?: string; /** Where they walk, one spot after the other and around again, and how fast. */ way?: Point[]; pace?: number; /** What they have in their hand. */ holds?: 'wrench'; /** What they do all day, sitting at their desk, and which way they look there. */ busy?: 'type' | 'stamp' | 'eat'; faces?: number; /** What they say if nobody has asked them anything. */ lines: string[]; /** Only while the story is between these steps. Whoever has been there stays until one leaves. */ from?: string; until?: string }
export type Question = { at: string; who: string; lines: string[]; options: string[]; right: number; yes: string; no: string }
export type Task =
  /** Somebody gets there. */
  | { do: 'arrive' }
  /** Something is touched, or each of several. secs: all of them in that time, or it begins again. */
  | { do: 'touch'; of: string[]; hint: string; secs?: number; late?: string; sound?: 'click' | 'clang' | 'chime'; /** What there is to read on it. */ tell?: Record<string, string[]> }
  /** Somebody in one's ear asks something, wherever one is, and asks again after a while. right: which answers will do; without it, any. keeps: what the answer is remembered as. */
  | { do: 'ear'; who: string; lines: string[]; options: string[]; replies: string[]; right?: number[]; again?: string[]; keeps?: string; /** Only on that floor. */ y?: number }
  /** Somebody is talked to. recall: what it says where the first line has {}, by what was answered back then, and the last of them for whoever can't be asked any more. right: which answer it takes; without one, any of them will do. */
  | { do: 'talk'; to: string; lines: string[]; options?: string[]; right?: number; replies?: string[]; /** It is no somebody, and doesn't mumble. */ quiet?: true; recall?: { of: string; says: string[] } }
  /** Things that have a question of their own, and each of them counts once. */
  | { do: 'ask'; of: Question[]; hint: string }
  /** A dial with so many places, of which one is right. The closer, the clearer. */
  | { do: 'dial'; at: string; places: number; right: number; hint: string; says: [far: string, near: string] }
  /** Pennies on a pendulum: each is worth so much of a second a day. */
  | { do: 'weigh'; at: string; off: number; each: number; most: number }
  /** Stand somewhere and look somewhere. */
  | { do: 'face'; from: Point; /** On which floor. */ y?: number; within: number; to: Point; hint: string }
  /** One of many that look alike. wrong: what there is to say about any other one. */
  | { do: 'pick'; of: string[]; right: string; hint: string; wrong: string; /** Or something about each of them. */ tell?: Record<string, string>; /** What comes of the right one. */ says?: string[] }
  /** One of several things is brought to somebody. items: what there is to say when one picks it up. same: what counts as what. */
  | { do: 'fetch'; items: Record<string, string>; same?: Record<string, string>; to: string; right: string; hint: string; lines: string[]; wrong: Record<string, string>; yes: string }
  /** Numbers that are typed into a lock. */
  | { do: 'code'; at: string; right: string; hint: string; no: string; wrong: Record<string, string> }
  /** A button lets something down, which stays for a while, and goes up again if nobody does anything with it. */
  | { do: 'lower'; at: string; of: string; down: number; stays: number; hint: string; swap: string; late: string }
  /** Somebody gets to a spot. */
  | { do: 'reach'; spot: Point; y?: number; within: number; hint: string }
  /** A clock that moves the sun, and stones, one for each hour: only the one that the shadow is on can be lifted. */
  | { do: 'shade'; at: string; hours: number[]; of: string[]; right: string; hint: string; lift: string; dark: string; wrong: Record<string, string> }
  /** Notes that are played, and have to be played back. */
  | { do: 'song'; at: string; notes: number[]; hint: string }
  /** A needle that goes around, and a button for when it is up. */
  | { do: 'beat'; at: string; every: number; within: number; hint: string }
  /** Something is sent, and comes back after so many seconds. */
  | { do: 'echo'; at: string; after: number; within: number; hint: string }
  /** Two things are let go of, and are both down after so many seconds. */
  | { do: 'drop'; at: string; secs: number; hint: string }
  /** Something that can only be done while nobody looks. */
  | { do: 'sneak'; at: string; past: string; sees: number; hint: string; caught: string }
  /** Something of one's own is left there, for good. */
  | { do: 'leave'; at: string; hint: string; lines: string[]; yes: string; }
  /** Walk along with somebody. */
  | { do: 'along'; with: string; secs: number; within: number; lines: string[] }
  /** Something that the place itself looks after, and says when it is done. */
  | { do: 'own'; spot: Point; y?: number }
export type Stop = {
  /** Where a clock turns the day (`shade`), the moment it begins with, in milliseconds. Everywhere else it is as late as it really is. */
  sun?: number
  on: { mark: Mark } | { site: string }
  /** The name of the place on the tour, what it says there, and which quest leads to it. */
  name: string; say: string; quest: string
  /** Where one comes out, what one sees first, and where the blue door for the way on stands. For places on the earth. */
  land?: Point; look?: Point; door?: [x: number, z: number, turn: number]
  /** From how far off one already sees something of it, where that is farther than usual. */
  seen?: number
  /** For a place with two ends: the same for the other one, where one comes out once a step has been done. */
  later?: { after: string; land: Point; look: Point; door: [x: number, z: number, turn: number] }
  props: Prop[]; folk: Folk[]
  /** What is done, by what the step of a quest waits for. */
  tasks: Record<string, Task>
}

/** The numbers over the arches of the Colosseum that can still be read, and where: on the tall side, from the west around the north. */
export const GATES = ARCHES.map((g) => ({ ...g, turn: (Math.atan2(-g.x, g.z) * 180) / Math.PI }))
export { roman }

/**
 * Inside the Colosseum, in the frame of the landmark: where the story wants one to go, and on which floor. The blocks are on the lowest walk
 * around the arena, on both sides of where one comes out by gate LII; the sand is the part of the floor that has been laid again; the lift
 * is the one that runs, two floors under it. Its plan is in colosseum.ts.
 */
export const ARENA = {
  seats: SEATS.map(({ number, bay }) => { const [x, z] = spot(bay + 0.5, 164); return { number, x, z, y: 12.02, turn: (Math.atan2(x, -z) * 180) / Math.PI } }),
  sand: { x: 84, z: 0, y: FLOOR }, gate: GATES.find((g) => g.number === 52)!,
  lift: { x: 65.6, z: 18.6, y: DEEP }, trunk: { x: 74.4, z: 18.8, y: DEEP, turn: 12 },
}
export const STOPS: Stop[] = [
  // the hunt for the slip of paper: see huntstops.ts
  CASTLE_STOP,
  ...HUNT,
  {
    on: { mark: 'eiffel' }, quest: 'tower', name: 'Paris: the Eiffel Tower', say: 'Temporary since 1889',
    land: [520, 0], look: [0, 0], door: [512, -27, -90], seen: 6000,
    props: [
      ...([[-116, -116], [116, -116], [116, 116], [-116, 116]].map(([x, z], i): Prop => ({ id: `tag${i}`, kind: 'tag', x, z, turn: [-45, 45, 135, -135][i], name: 'A tag on the foot of the tower', word: 'TO BE REMOVED', until: 'tower:tag' }))),
      { id: 'radio', kind: 'radio', x: 46, z: 14, y: SECOND, turn: 90, name: 'An old receiver, with a wire up the whole tower' },
      { id: 'bench', kind: 'here', x: BENCH.x, z: 2, y: BENCH.floor, name: 'A bench' },
    ],
    folk: [{ id: 'wrench', name: 'The one with the wrench', holds: 'wrench', x: 10, z: 34, who: { shape: 'boulder', skin: '#9aa39a', cloth: '#d9772f' }, lines: ['Lefty loosey. Two and a half million rivets. I will be done by Thursday, some Thursday.', 'It is nothing personal. It says here: TEMPORARY.', 'The hoist is mine. I hung it up myself. It was for taking things out, one after the other, and that last.'] },
      { id: 'tilda', name: 'Tilda', x: HERS[0], z: HERS[1], y: BENCH.floor, who: 'tilda', busy: 'eat', faces: 90, from: 'tower:why', lines: ['“It does that every hour, once it’s dark,” she says. “For five minutes. But it isn’t the hour.” She looks at it for a while. “I haven’t done anything. I’ve only said it.”', '“I’ll stay until I have to be somewhere,” she says. “I don’t know yet where that is. I’ll ask.”', '“Six hundred and seventy-four down as well,” says Tilda. “I’ve only just thought of that.”'] }],
    tasks: {
      'visit:eiffel': { do: 'arrive' },
      'tower:lunch': { do: 'ear', who: 'Tilda', keeps: 'lunch',
        lines: ['Are you there? Good. It’s nothing. It’s only a question.', 'If somebody were to make a sandwich. And I’m not saying that anybody is. What would be on yours?'],
        options: ['Cheese.', 'Egg.', 'Whatever you’re having.'],
        replies: ['“Cheese,” she says. You hear a pencil. “No reason.”', '“Egg,” she says. You hear a pencil. “No reason.”', 'It is quiet for a moment. “Nobody has ever said that to me,” says Tilda. Then you hear a pencil. “No reason. Go on.”'] },
      'tower:tag': { do: 'touch', of: ['tag0', 'tag1', 'tag2', 'tag3'], hint: 'E to pull it off', sound: 'click' },
      'tower:reason': { do: 'talk', to: 'wrench', lines: ['Somebody took off my tags. All four. That is a lot of nerve, or a reason.', 'It was allowed to stay for twenty years. That was over in 1909. So why is it still here?'], options: ['People like the view.', 'It is a very good antenna. They needed it for the radio.', 'Nobody had a box that big.'], right: 1, replies: ['“They hated it,” they say. “There was a letter, signed by everybody who had a beard. A view is no reason. Not on my form.”', '“Useful!” The wrench goes back into the belt. “Useful is on the form. There is a box for it, and I have never been able to tick it.”', '“I do,” they say. “I have it with me.” You decide not to ask where.'] },
      'tower:up': { do: 'reach', spot: [34, 0], y: SECOND, within: 20, hint: 'It is upstairs' },
      'tower:tune': { do: 'dial', at: 'radio', places: 9, right: 6, hint: 'E to turn it a little further', says: ['Crackle, and somebody’s weather', 'There is something behind the crackle'] },
      'tower:company': { do: 'ear', who: 'Tilda', y: SECOND, right: [0, 1],
        lines: ['You’ve stopped moving. Is that good stopped, or bad stopped?', 'I was going to say: I’m coming up. I’d got my coat on. And then I thought, no. I said that I’d ask.', 'So I’m asking. Would you like some company?'],
        again: ['It’s me again. I’ve read the same page four times.', 'Would you like some company now? You can still say no.'],
        options: ['Yes.', 'I was hoping that you’d ask.', 'I’d like to be by myself for a bit.'],
        replies: ['“Oh,” she says. “Good. I’m already in the closet at the bottom. I’ll take the stairs. I don’t get into anything that hangs from somebody with a wrench.”', 'It is quiet for a moment. “I was hoping that you would be,” says Tilda. “I’m in the closet at the bottom. I’ll take the stairs. I don’t get into anything that hangs from somebody with a wrench.”', '“All right,” she says. And it is. “I’m down here, with a book. There’s no hurry.”'] },
      'tower:wait': { do: 'touch', of: ['bench'], hint: 'E to sit down' },
      'tower:why': { do: 'talk', to: 'tilda', recall: { of: 'lunch', says: ['Cheese. As ordered.', 'Egg. As ordered.', 'The same as mine. I hope that you like mustard.', 'I couldn’t read my own writing. It’s cheese.'] },
        lines: ['{} And there’s a little packet of salt, in the paper. I take one from everywhere. Everybody thinks that theirs is the good one.', 'This one is from a gas station next to a dry lake. It’s the worst salt in the world. But it has a point of view.', 'So when we hear where the other eight are, I’m going to write to them. I’ll ask whether I may have a packet. People tell you a lot, if that’s all you want from them.', 'Can I ask you something else? Your leaf blower. It was the first thing that you ever did down there. Nobody would have noticed. Why did you bother?'],
        options: ['There was nothing wrong with it. It was only empty.', 'Somebody had asked me to.', 'I wanted to see whether I could.'],
        replies: ['“That’s what I said about the gate,” says Tilda. She folds her paper in half, and in half again.', '“I had,” she says. “In a letter with no name on it. And you simply did it.” She thinks about that. “That is nice. And you should really stop doing it.”', '“Yes,” she says, very quietly. “That’s how it starts.”'] },
      'tower:told': { do: 'talk', to: 'tilda',
        lines: ['They told me that the gate was for mail. And medicine. In an hour, to anybody, anywhere. I had a plant on my desk, and I believed it for six years.', 'Then one morning eleven soldiers stood in front of it. They walked in through our ring, and they came out of another one, a long way off. I never found out where. It was in the hallway of somebody’s house. There were coats hanging on it.', 'Nobody was hurt. They had a look around, and wrote down what they saw. They were back before my coffee was cold, and everybody in that cellar clapped.', 'I could see through it. There was somebody in that hallway, with a ladle. They didn’t look at the soldiers. They looked at me. Because I was the only one who wasn’t surprised.'],
        options: ['You didn’t know.', 'What happened to the people in the house?', 'Give her the rest of your sandwich.'],
        replies: ['“No,” says Tilda. “But I hadn’t asked, either. So now I ask.”', '“I don’t know,” she says. “Nobody went back to say sorry. I’d like to, one day. I only know the coats.”', '“You hate the crust,” she says. She eats it anyway.'] },
    },
  },
  {
    on: { mark: 'bigben' }, quest: 'seconds', name: 'London: Big Ben', say: 'Accurate to the penny',
    land: [-40, -92], look: [0, 0], door: [-78, -70, -150],
    props: [{ id: 'tray', kind: 'pennies', x: -34, z: -34, turn: 175, name: 'A pendulum, for practice, and a tray of old pennies' }],
    folk: [
      { id: 'winder', name: 'The clock mechanic', x: -26, z: -46, who: 29, lines: ['We go up three times a week, on foot. Three hundred and thirty-four steps, and then you check it against your phone, and it is right.', 'One penny on the pendulum, and it gains two fifths of a second a day. Take it off, and it loses them again. We have tried other things. There is nothing better than a penny.', 'Your letter of 1776? Lovely handwriting. We have older ones. There is an envelope here for you from the clerk. I am to give it to you once the clock is right.'] },
      { id: 'tourist', name: 'Somebody with an empty tray', x: -58, z: -52, who: { shape: 'bird', skin: '#7a8fb0', cloth: '#efdcb4' }, lines: ['I did not take them. I borrowed them. For a clock. It is not the same clock, that is all.'] },
    ],
    tasks: {
      'visit:bigben': { do: 'arrive' },
      'clock:right': { do: 'weigh', at: 'tray', off: 2, each: 0.4, most: 8 },
      'clock:ask': { do: 'talk', to: 'tourist', lines: ['All right. It was me. There is an older one, out in the fields, all stones, and nobody has ever wound it.', 'I thought that it must be slow by now! So I put five pennies in the middle. It did not care. It was on time.', 'You can have them back. You only have to stand where it is, and look where it looks.'] },
    },
  },
  {
    on: { mark: 'henge' }, quest: 'henge', name: 'England: Stonehenge', say: 'One tick a year',
    land: [0, 100], look: [0, 0], door: [46, 92, 0],
    props: [{ id: 'five', kind: 'penny', x: 0, z: -74, name: 'Five old pennies, in a neat pile', from: 'henge:penny', until: 'henge:penny' }],
    folk: [{ id: 'walker', name: 'Somebody with a thermos', x: 24, z: 74, who: 53, lines: ['I come for the longest day, every year. There are thousands of us, and nobody says a word when it comes up.', 'It comes up over the lone stone, out past the way in. In the winter it goes down exactly on the other side.', 'The way in? Straight ahead from the blue door, and out again at the back.', 'Whoever put these up was sure that this is the middle of the world. When the sun comes up, they are right.'] }],
    tasks: {
      'visit:henge': { do: 'arrive' },
      'henge:face': { do: 'face', from: [0, 0], within: 13, to: [0, -250], hint: 'You are in the middle of it. Turn slowly' },
      'henge:penny': { do: 'touch', of: ['five'], hint: 'E to pick them up', sound: 'chime' },
    },
  },
  {
    on: { mark: 'colosseum' }, quest: 'row', name: 'Rome: the Colosseum', say: 'Fifty thousand seats, all of them numbered',
    land: [-26, -322], look: [0, -200], door: [-70, -312, 180],
    props: [
      ...GATES.map(({ number, x, z, turn }): Prop => ({ id: `gate${number}`, kind: 'plate', x, z, turn, name: 'A number over an arch', word: roman(number) })),
      ...(BUILT.arena ? [
        ...ARENA.seats.map(({ number, x, z, y, turn }): Prop => ({ id: `seat${number}`, kind: 'cut', x, z, y, turn, name: 'A row of stone, with a number', word: roman(number) })),
        { id: 'winch', kind: 'winch' as const, ...ARENA.lift, name: 'A winch, with a new rope' },
        { id: 'trunk', kind: 'trunk' as const, ...ARENA.trunk, name: 'A suitcase that nobody picked up' },
      ] : []),
    ],
    folk: [{ id: 'queue', name: 'Somebody in line', x: 14, z: -296, who: 47, lines: ['Is this the line? I have been told that it is this line.'] }],
    tasks: {
      'visit:colosseum': { do: 'arrive' },
      'row:ticket': { do: 'talk', to: 'queue', lines: ['Oh, good, somebody who works here! You do work here. You look like it.', 'I have a ticket for the opening. A hundred days of shows! It is on a piece of a pot. That is how they did it.', 'I can’t find my gate, and I will not leave the line to look for it. I have been in it since the year 80. People laugh when I say that, so I have begun to laugh as well.'] },
      'row:gate': { do: 'pick', of: GATES.map((g) => `gate${g.number}`), right: 'gate52', hint: 'E to knock', wrong: 'Not this one. L is fifty, X is ten, V is five. They wrote a four with four strokes' },
      ...(BUILT.arena ? {
        'row:seat': { do: 'pick', of: ARENA.seats.map((s) => `seat${s.number}`), right: 'seat7', hint: 'E to sit down for a moment', wrong: 'Not this block. V is five, and each I is one more' },
        'row:sand': { do: 'face', from: [ARENA.sand.x, ARENA.sand.z], y: ARENA.sand.y, within: 16, to: [ARENA.gate.x, ARENA.gate.z], hint: 'You are in the middle of it. Gate LII is up there somewhere' },
        'row:lift': { do: 'touch', of: ['winch'], hint: 'E to turn it', sound: 'clang' },
        'row:case': { do: 'touch', of: ['trunk'], hint: 'E to read the tag', sound: 'click' },
      } satisfies Record<string, Task> : {}),
      'row:tell': { do: 'talk', to: 'queue', lines: ['You found it? And? Has it begun?'], options: ['It is over. You did not miss anything good.', 'It is over, and the building is better without the show.', 'It has been over for 1,900 years. I am sorry.'], replies: ['“Not good?” You tell them what the show was. They are quiet for a while. “Then I am glad about the line,” they say.', 'They look up at all of those arches, with only the sky in them. “It is,” they say. “It really is.”', '“That long?” they say. “It did feel long.” And then: “It is all right. One meets very nice people in a line.”'] },
    },
  },
  {
    on: { mark: 'pyramids' }, quest: 'souvenir', name: 'Egypt: the pyramids of Giza', say: 'Please go quietly',
    land: [60, 640], look: [0, 0], door: [104, 624, 0],
    props: [
      { id: 'block', kind: 'stone', x: 38, z: 588, name: 'A long, flat stone with a corner missing', until: 'stone:take' },
      { id: 'gapA', kind: 'square', x: -52, z: 380, name: 'A gap, about as wide as it is high' },
      { id: 'gapB', kind: 'tall', x: 6, z: 380, name: 'A gap, narrow and tall' },
      { id: 'gapC', kind: 'long', x: 66, z: 380, name: 'A gap, long and flat, and one corner of it is full' },
      { id: 'leaflet', kind: 'book', x: 92, z: 440, turn: -20, name: 'The leaflet, on a stand' },
    ],
    folk: [{ id: 'sorry', name: 'Somebody with a very heavy bag', x: 26, z: 596, who: { shape: 'snail', skin: '#c9b07a', cloth: '#35b8ae' }, lines: ['It was on the ground. That is what everybody says, isn’t it? It was only on the ground.', 'I had it on a shelf. Every time I looked at it, it looked back.'] }],
    tasks: {
      'visit:pyramids': { do: 'arrive' },
      'stone:take': { do: 'touch', of: ['block'], hint: 'E to lift it. With your knees', sound: 'clang' },
      'stone:fit': { do: 'pick', of: ['gapA', 'gapB', 'gapC'], right: 'gapC', hint: 'E to try the stone here', wrong: 'It does not go in. The stone is long and flat, and one of its corners is gone' },
      'stone:book': { do: 'ask', hint: 'E to correct it', of: [{ at: 'leaflet', who: 'The leaflet', lines: ['It says here: “Built by the Office, as signs for parking.” There is room next to it for a correction.'], options: ['Built by a lost civilization, with lasers.', 'Built by people, who were paid in bread and beer.', 'Leave it as it is.'], right: 1, yes: 'You cross out THE OFFICE and write PEOPLE. It is a shorter word, and it is true.', no: 'You read it once more. The stones over there disagree, all two million of them.' }] },
    },
  },
  {
    on: { mark: 'tokyo' }, quest: 'copy', name: 'Tokyo: Tokyo Tower', say: 'Not a copy. Do not say copy',
    land: [0, 250], look: [0, 0], door: [46, 236, 0],
    props: [{ id: 'chimes', kind: 'chimes', x: -14, z: 136, name: 'Four pipes, tuned to the tower' }],
    folk: [{ id: 'tokyo', name: 'The clerk from Tokyo', x: 14, z: 142, who: { shape: 'stilt', skin: '#e3b08c', cloth: '#c9a873' }, lines: ['It is ten feet taller. I do not want to make anything of it. It is only a number. It is a larger number.', 'Everybody writes to us and says: we have the original. We nod. We have a very good copy, and it has outlived two originals.'] }],
    tasks: {
      'visit:tokyo': { do: 'arrive' },
      'copy:sorry': { do: 'talk', to: 'tokyo', lines: ['You are from the leaflet.', 'Two words. “See Paris.” I have looked after this tower for every one of its years, and that is what it says. See. Paris.'], options: ['I am sorry. It is a tower of its own, and we should have come and looked.', 'But it does look like it.', 'Which leaflet?'], right: 0, replies: ['They nod. You nod. They nod a little lower. This goes on for a while, and at the end of it nobody is angry any more.', 'It gets very quiet. Even the traffic is listening. You would like to say that again, differently.', 'They take out the leaflet. They have it with them. They have it with them every day.'] },
      'copy:song': { do: 'song', at: 'chimes', notes: [2, 0, 3, 1, 2], hint: 'E to listen' },
    },
  },
  {
    on: { mark: 'opera' }, quest: 'orange', name: 'Sydney: the Opera House', say: 'One ball, in pieces',
    land: [0, 470], look: [0, 0], door: [52, 452, 0],
    props: [
      ...([[-120, 420], [-46, 438], [104, 414], [30, 408], [150, 440]].map(([x, z], i): Prop => ({ id: `peel${i}`, kind: 'peel', x, z, turn: i * 73, name: 'A piece of orange peel', until: 'peel' }))),
      { id: 'table', kind: 'table', x: 64, z: 430, name: 'A small table, with a view' },
    ],
    folk: [{ id: 'peeler', name: 'Somebody with sticky fingers', x: 74, z: 436, who: { shape: 'softboiled', skin: '#e8d6b8', cloth: '#d9772f' }, lines: ['They worked on that roof for years. Every piece was another shape, and every piece needed another mold, and nobody could pay for it.', 'And then somebody saw that they could all be cut out of one ball. The same ball! I have been trying it with an orange since. This is my ninth.', 'What have you got there, a stain? And another one of the same stain? I had that. Mine was an orange.'] }],
    tasks: {
      'visit:opera': { do: 'arrive' },
      'peel': { do: 'touch', of: ['peel0', 'peel1', 'peel2', 'peel3', 'peel4'], hint: 'E to pick it up', sound: 'click' },
      'peel:whole': { do: 'touch', of: ['table'], hint: 'E to put the pieces together', sound: 'chime' },
    },
  },
  {
    on: { mark: 'shuttle' }, quest: 'pin', name: 'Florida: the Space Shuttle', say: 'Holding at nine minutes, since 2011',
    land: [6, 112], look: [0, 0], door: [44, 100, 0],
    props: [
      { id: 'desk', kind: 'desk', x: 0, z: 68, name: 'A desk with one button' },
      { id: 'leaflet', kind: 'book', x: -18, z: 76, turn: 14, name: 'The leaflet, on a stand' },
    ],
    folk: [{ id: 'flight', name: 'Somebody with a headset', x: 11, z: 72, who: 61, lines: ['Holding at nine minutes. We always held at nine minutes, to see whether anybody had a bad feeling.', 'I went home for a while. But nobody ever said go.', 'Everybody who ever drew a map put themselves in the middle of it. From up there it has no middle. I have it from people who looked.'] }],
    tasks: {
      'visit:shuttle': { do: 'arrive' },
      'pin:go': { do: 'beat', at: 'desk', every: 2.4, within: 0.22, hint: 'E when the needle is up at zero' },
      'pin:map': { do: 'touch', of: ['leaflet'], hint: 'E to hold it against the light', sound: 'chime' },
    },
  },
  // the oldest of the nine, in the dark: see cavestop.ts
  ...(BUILT.cave ? [MAROS] : []),
  // the stones of the lighthouse, and what is under the fort: see pharosstop.ts
  ...(BUILT.alexandria ? [PHAROS] : []),
  // somebody else's rocket: see launchstop.ts
  ...(BUILT.launch ? [PAD] : []),
  // the moon
  {
    on: { site: 'wreck' }, quest: 'stones', name: 'Behind the ridge', say: 'One very long skid mark',
    props: ([[25, -62], [44, -86], [68, -118]] as const).map(([x, z], i): Prop => ({ id: `blue${i}`, kind: 'blue', x, z, turn: i * 100, name: 'Something blue, where the ground is torn open', from: 'stone:blue', until: 'stone:blue' })), folk: [],
    tasks: { 'stone:blue': { do: 'touch', of: ['blue0', 'blue1', 'blue2'], hint: 'E to pick it up', sound: 'chime' } },
  },
  {
    on: { site: 'apollo17' }, quest: 'tape', name: 'Taurus-Littrow', say: 'Nobody since',
    props: [
      ...([[-40, -52], [12, -84], [58, -48], [-34, 10]].map(([x, z], i): Prop => ({ id: `map${i}`, kind: 'map', x, z, turn: i * 67, name: 'A map of the moon', until: 'tape:map' }))),
      { id: 'fender', kind: 'fender', x: 29, z: -13, turn: 20, name: 'The car, where a fender is missing' },
    ], folk: [],
    tasks: { 'tape:map': { do: 'touch', of: ['map0', 'map1', 'map2', 'map3'], hint: 'E to pick it up', sound: 'click' }, 'tape:fix': { do: 'touch', of: ['fender'], hint: 'E to tape the maps on', sound: 'chime' } },
  },
  {
    on: { site: 'apollo11' }, quest: 'ring', name: 'Sea of Tranquility', say: 'Two pairs of boots, and two that were here before you',
    props: [{ id: 'prints', kind: 'prints', x: 15, z: -16, turn: 160, name: 'Footprints, and rather small ones' }], folk: [],
    tasks: { 'look:prints': { do: 'touch', of: ['prints'], hint: 'E to have a look', sound: 'chime' } },
  },
  {
    on: { site: 'lunokhod1' }, quest: 'lost1', name: 'Sea of Rains', say: 'Found in 2010, exactly where it was',
    props: [{ id: 'mirror', kind: 'mirror', x: 6, z: -25, turn: 20, name: 'Its mirror: fourteen small corners of glass' }], folk: [],
    tasks: { 'mirror:dust': { do: 'touch', of: ['mirror'], hint: 'E to wipe the dust off', sound: 'chime' }, 'mirror:ping': { do: 'echo', at: 'mirror', after: 2.6, within: 0.4, hint: 'E to send a flash home' } },
  },
  {
    on: { site: 'vonkarman' }, quest: 'far', name: 'Von Kármán', say: 'The quiet part',
    props: [{ id: 'ear', kind: 'radio', x: -38, z: -14, turn: 40, name: 'A receiver with one very long wire' }],
    folk: [{ id: 'sitter', name: 'Somebody who listens', x: -30, z: -20, who: { shape: 'horn', skin: '#6f7fb0', cloth: '#1d3a3a' }, lines: ['Shh.'] }],
    tasks: {
      'far:ask': { do: 'talk', to: 'sitter', lines: ['Shh. You are standing on the quiet part.', 'Do you hear that? No? That is it. Every phone, every radio, every song you people ever sent out, and here there are two thousand miles of rock in front of it.', 'One can hear the rest from here. The old things. Your scientists want to build an ear on this side, and they are right. I got here first. Try it, but slowly.', 'You have come in a small ship with a trash can on it. They have taken off their sunglasses to look at it.'], options: ['Is that your ship?', 'You have a parking ticket', 'Aren’t you cold?'], replies: ['It was. Keep it. Reporting it lost takes eleven forms, and one of them asks what I was doing here.', 'I know. I have nine. Is this one paid? Then it is yours, that is how we do it where I am from. Where are you from? Oh. Of course.', 'It is a very good coat. The ship is cold. Is it still cold? You have kept the smell, I see.'] },
      'far:tune': { do: 'dial', at: 'ear', places: 11, right: 8, hint: 'E to turn it a little further', says: ['A star, clearing its throat', 'It is getting quieter. That is good, here'] },
    },
  },
  // the planets
  {
    on: { site: 'viking1' }, quest: 'dust', name: 'Chryse Planitia', say: 'Still sending, to the ground',
    props: [{ id: 'dish', kind: 'dish', x: 12, z: -24, name: 'The crank of its dish' }], folk: [],
    tasks: { 'viking:dish': { do: 'dial', at: 'dish', places: 8, right: 5, hint: 'E to turn the dish a little', says: ['Nothing. It looks at the ground', 'A crackle. The earth is close to where it looks'] } },
  },
  {
    on: { site: 'venera13' }, quest: 'oven', name: 'Phoebe Regio', say: 'Two hours and seven minutes',
    props: ([[-26, -44], [22, -56], [44, -12], [-44, -4]].map(([x, z], i): Prop => ({ id: `bolt${i}`, kind: 'bolt', x, z, turn: i * 50, name: i < 2 ? 'A lens cap' : 'A bolt', until: 'oven:cap' }))), folk: [],
    tasks: { 'oven:cap': { do: 'touch', of: ['bolt0', 'bolt1', 'bolt2', 'bolt3'], hint: 'E to pick it up. It is hot', secs: 127, late: 'Your boots are soft. You drop everything, and dance back to where it is only very hot', sound: 'click' } },
  },
  {
    on: { site: 'mercury' }, quest: 'evening', name: 'Mercury', say: 'Always the same evening',
    props: [],
    folk: [{ id: 'stroller', name: 'Somebody out for a walk', x: -14, z: -26, who: { shape: 'tower', skin: '#b8577f', cloth: '#efdcb4' }, way: [[-14, -26], [-90, -60], [-60, -130], [40, -120], [60, -50]], pace: 3.3, lines: ['Can’t stop. It would get dark.'] }],
    tasks: { 'evening:walk': { do: 'along', with: 'stroller', secs: 50, within: 15, lines: ['Oh, company! Keep up, please. If I stop, it gets dark. If I hurry, it gets hot', 'It only turns two miles an hour. So I walk two miles an hour. It has been the same evening for nine years', 'Look at it. People run after this at home, with cameras. It is over before they have found the button', 'I had an office once. It had a window. I saw the sun in it twice'] } },
  },
  {
    on: { site: 'pluto' }, quest: 'census', name: 'Pluto', say: 'Population: opinions',
    props: [{ id: 'form', kind: 'form', x: -12, z: -34, turn: 10, name: 'Form 9, for the tenth time', word: 'WHAT ARE YOU?' }],
    folk: [{ id: 'local', name: 'Somebody who lives here', x: -20, z: -38, who: { shape: 'fur', skin: '#a9c4d8', cloth: '#5a46a0' }, lines: ['They had a vote about us. In Prague! Did anybody ask us? We do not even know where Prague is.'] }],
    tasks: { 'census:form': { do: 'ask', hint: 'E to fill it in', of: [{ at: 'form', who: 'Form 9', lines: ['1. WHAT ARE YOU? Tick one box only.', 'Somebody looks over your shoulder, and breathes loudly.'], options: ['A planet', 'Not a planet', 'Draw a third box, and write: PLUTO'], right: 2, yes: '“Pluto,” they read. They read it twice. “That is the first time that anybody has got it right.”', no: '“That is what the other nine said,” they say, and hand you a new form. They have a stack of them.' }] } },
  },
  // and all the way down: see downstop.ts
  DOWNSTOP,
  // the funnel and the glass in the lab, and the guard at gate one: see labstop.ts
  FUNNEL_RED, GLASS_MIX, GUARD,
  // where the nine meet: see assemblystop.ts
  HALL,
  // and there again, on the last evening: see sameroom.ts
  ...SAME_STOPS,
  ...ENCORE_STOPS,
  // and beside the road: see asidestops.ts
  ...ASIDE_STOPS,
]
type OnEarth = Stop & { on: { mark: Mark }; land: Point; look: Point; door: [number, number, number] }
if (BUILT.ward) STOPS.push(WARD_STOP)
// behind the door in the lab with LII over it, and what comes of it: see eightystop.ts
if (BUILT.eighty) STOPS.push(...eightyStops())
export const stopAt = (mark: string) => STOPS.find((s): s is OnEarth => 'mark' in s.on && s.on.mark === mark) ?? null
/** Where there are several stops at one place, the story says which of them it is about. */
export const stopOn = (site: string, s?: Story) => { const all = STOPS.filter((o) => 'site' in o.on && o.on.site === site); return (s && all.find((o) => dueAt(s, o))) ?? all[0] ?? null }
/** Whether what is next in the quest of a stop is somewhere that no tour goes to. */
const away = (s: Story, stop: Stop) => STOPS.some((o) => o.quest === stop.quest && 'site' in o.on && dueAt(s, o))
/** Where the tour goes by now: everywhere on the earth that the story leads or has led to. What it leads to now comes first. */
export function tour(s: Story): { stop: OnEarth; now: boolean }[] {
  const all = open(s)
  const at = STOPS.flatMap((stop) => { const now = all.some((q) => q.id === stop.quest) || (flight(s, stop) && all.some((q) => ['wreck', 'scrap', 'ship'].includes(q.id))); return 'mark' in stop.on && (now || s.done.includes(stop.quest)) ? [{ stop: stop as OnEarth, now: now && !away(s, stop) }] : [] }).sort((a, b) => +b.now - +a.now)
  // some places have more than one thing to do, but nobody has to go there twice for it
  return at.filter((o, i) => at.findIndex((p) => p.stop.name === o.stop.name) === i)
}
/** Where one comes out there: at its other end, if the story is past the first one. */
export function landing(s: Story, stop: OnEarth): { land: Point; look: Point } {
  const { later } = stop
  const q = later && open(s).find((o) => o.id === stop.quest)
  if (!later || (q ? stepOf(s, q).i <= q.steps.findIndex((t) => t.on.includes(later.after)) : !past(s, stop.quest) || !flight(s, stop))) return stop
  return later
}
/** Whether they know the way to the seat, and can have it again. */
const flight = (s: Story, stop: Stop) => stop.quest === 'launch' && rode(s)
export type Due = { quest: Quest; step: number; now: number; all: [on: string, task: Task][] }
/** What there is to do at a stop right now: each way to do what the step waits for. */
export function dueAt(s: Story, stop: Stop): Due | null {
  const quest = open(s).find((q) => q.id === stop.quest)
  if (!quest) return null
  const { i, step, now } = stepOf(s, quest)
  const all = step?.on.flatMap((on): [string, Task][] => (stop.tasks[on] ? [[on, stop.tasks[on]]] : [])) ?? []
  return all.length ? { quest, step: i, now, all } : null
}
/** Whether something is there, by how far the story is. */
export function standing(s: Story, stop: Stop, p: Pick<Prop, 'from' | 'until'>): boolean {
  if (!p.from && !p.until) return true
  if (past(s, stop.quest)) return false
  const q = open(s).find((o) => o.id === stop.quest)
  if (!q) return !p.from
  const at = stepOf(s, q).i
  const index = (on: string) => q.steps.findIndex((t) => t.on.includes(on))
  return (!p.from || at >= index(p.from)) && (!p.until || at <= index(p.until))
}

// ---------- the small things one does ----------
/** How far a dial is from right, from 0 to 1. */
export const offBy = (at: number, right: number, places: number) => { const d = Math.abs(at - right) % places; return Math.min(d, places - d) / Math.floor(places / 2) }
/** How many seconds a day a clock is wrong by, with so many pennies on it. */
export const wrongBy = (t: { off: number; each: number }, many: number) => Math.round((many * t.each - t.off) * 10) / 10
/** Whether somebody presses while a needle that takes so long to go around is up. */
export const onBeat = (time: number, every: number, within: number) => { const d = ((time % every) + every) % every; return Math.min(d, every - d) <= within }
export const inTime = (since: number, after: number, within: number) => Math.abs(since - after) <= within
/** Whether somebody stands there and looks there. */
export function faces(me: { x: number; z: number; yaw: number }, t: { from: Point; within: number; to: Point }): 'far' | 'no' | 'yes' {
  if (Math.hypot(me.x - t.from[0], me.z - t.from[1]) > t.within) return 'far'
  const [dx, dz] = [t.to[0] - me.x, t.to[1] - me.z]
  return (-Math.sin(me.yaw) * dx - Math.cos(me.yaw) * dz) / Math.hypot(dx, dz) > 0.985 ? 'yes' : 'no'
}
/** Whether somebody who looks along yaw can see a spot. */
export function seen(who: { x: number; z: number; yaw: number }, x: number, z: number, far: number) {
  const [dx, dz] = [x - who.x, z - who.z]
  const d = Math.hypot(dx, dz)
  return d < far && (d < 5 || (-Math.sin(who.yaw) * dx - Math.cos(who.yaw) * dz) / d > 0.35)
}
/** One more note of a song that is played back: how many are right by now, or null when that one was wrong. */
export const sung = (notes: number[], right: number, note: number) => (notes[right] === note ? right + 1 : null)
/** What a fetched thing counts as. */
export const countsAs = (t: { same?: Record<string, string> }, id: string) => t.same?.[id] ?? id
