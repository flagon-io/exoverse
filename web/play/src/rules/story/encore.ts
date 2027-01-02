/**
 * From the field where the war stopped to the last evening: gold, the door in the fence, Tilda, the song, whoever has been holding the handle, and
 * the long way home. Rules and words only. Gold is cooked in game/lab/gold.ts, the fence is in game/fence.ts, the city in universes/exo/encore.ts
 * and the village in game/places/river.ts. Nobody in here is blamed, nobody thanks anybody at length, and nothing in it can be lost.
 */
import type { Drop } from '../things/palette'
import { NOTEBOOK } from './journey'
import type { Letter } from './mail'
import type { Said } from './sameroom'
import type { Stop, Task } from './stops'
import type { Quest, Story } from './story'

export const GOLD = '#ffb521'
export const RIVER = { space: 'river', site: 'river' } as const

/** What comes the day after Fallow. */
export const SORRY: Letter = { id: 'ferren', after: 'chair', from: 'Ferren, at the Layover', title: 'I wanted you to hear it from me', text: [
  'I have thought about what you told us. It was wrong, what was done to your neighbor. I have said so, and it is in writing.',
  'But you have a door that no one can hold shut, and you made it in a basement. If you could, then somebody else will.',
  'When we all meet in your hall there will be one item: to close every gate there is, everywhere, for good. It was done before, and it ended a war. I am the one who is going to ask for it.',
  'I hope that you are eating properly.',
] }

const GILD: Quest = {
  id: 'gold', chapter: 'Do not descale', name: 'The last page', after: ['chair', 'edge', 'blend'], from: NOTEBOOK,
  say: 'Tilda is behind a fence, and no color that you have gets through it. There is one that nobody has made since the bridge.',
  hello: [
    'The last page of her book is a recipe. “All six, as much of each as of the others. That’s what the bridge was. I only ever had the one.”',
    '“Not in a clean pot. They have to have got along in there before.”',
    'And at the bottom, smaller: “Sit up with it. It gets lonely around three.”',
  ],
  steps: [
    { say: 'You never did descale the machine with the note on it. Open it, and look inside', on: ['gold:look'], then: 'Inside is a crust of everything that you have ever cooked in there, red and green, baked into each other until neither of them wins. So that is why' },
    { say: 'At the taps: let the machine drink from all six, until each of them stands level with the brass ring. Then shut them', on: ['gold:pour'], then: 'As much of each as of the others. For a moment all of them get along, and nobody sneezes' },
    { say: 'It has to cook for two nights, and it shouldn’t be by itself. Pull up the chair', on: ['gold:night'], many: 2, then: 'Toward morning the last of them stops pushing. The light in the room changes' },
    { say: 'Hold your portal gun under the tap', on: ['gold:fill'], then: 'Your gun has always rattled a little. Now it lies still in your hand. There is enough in it for one door, and it will have to be a large one' },
  ],
}
const OPENS: Quest = {
  id: 'exo', chapter: 'Allhours', name: 'It opens outward', after: ['gold'], from: NOTEBOOK,
  say: 'You have gold for one door. There is one fence, and you know where it is.',
  steps: [
    { say: 'Fly to the end of everything once more, straight ahead, and shoot at the fence from the nose of the ship', on: ['fence:gold'], then: 'This one doesn’t open by itself. It stands there, gold, and shines through to the other side, and waits. After a while somebody opens it' },
    { say: 'Go in', on: ['land:exo'], then: 'A city. ALLHOURS, it says over the roofs. It has never closed, and every street has its own time of day' },
    { say: 'Where midnight meets morning is a bar, the Half Past. Look who is sitting in it', on: ['exo:tilda'], then: 'Nobody says anything. One of the guards pushes the peanuts over' },
    { say: 'Tilda is looking at her hands. Hear what she has to say', on: ['exo:nearly'], then: 'She asks whether anybody would like more peanuts. Nobody does, and she gets some' },
    { say: 'The largest of the guards is looking into his glass. Sit with him for a moment', on: ['exo:guard'], then: 'He moves his stool a little, so that there is room for yours' },
    { say: 'Tilda would like to know what is in the gun', on: ['exo:gun'], then: 'All four of them are quiet for a moment. “There,” says Tilda. “Salt”' },
    { say: 'You could all be home before the glasses are empty. Tell her so', on: ['exo:up'], then: 'High over the great stage is one small window, with its light on. There is no stair' },
  ],
}
const SONG: Quest = {
  id: 'encore', chapter: 'Everybody knows this one', name: 'The whole song', after: ['exo'],
  say: 'Somebody does the lights up there, and people say that it takes the whole song to get up to them. Everybody here knows it.',
  steps: [
    { say: 'Ask around how it goes on. Three people, in three hours of the city', on: ['song:ask'], many: 3, then: 'They all stop at the same place, and laugh. There has to be more of it' },
    { say: 'At the end of the pier the sun has been going down since they built it. One can think there. Sit down', on: ['song:pier'], then: 'It is the note that you put into a leaf blower. It is what every blue door hums. You have known it all along' },
    { say: 'Tilda is waiting at the great stage. Sing it, as far as anybody can', on: ['song:sing'], then: 'The street joins in, and then the sky. It gets to the place where everybody stops. This time nobody laughs' },
    { say: 'From high up, hoarse, as if it hadn’t been used in a long time, one voice hums two notes, and waits. You know how one does that', on: ['song:back'], then: 'A ladder comes down' },
  ],
}
const BOOTH: Quest = {
  id: 'booth', chapter: 'After you', name: 'It takes two', after: ['encore'],
  say: 'There is a light on up there, and somebody who knows what two notes are for.',
  steps: [
    { say: 'Climb up. Tilda is right behind you', on: ['booth:up'], then: 'One chair, one flask, and no particular time. A handle comes out of the wall, and there is a hand on it. The handle has worn down to fit' },
    { say: 'Somebody has been up here for a long while. Listen to them', on: ['booth:lull'], then: 'Until after supper, it was supposed to be' },
    { say: 'You have held one of those yourself. Tell them', on: ['booth:let'], then: 'They have wanted to open it for a long time. It takes two' },
    { say: 'Put your hand next to theirs', on: ['booth:open'], then: 'You walk the handle around, slowly, so that nobody gets a fright. All along the edge of everything the fence folds up, and lies down flat. It doesn’t need holding like that' },
    { say: 'From the front row one sees the whole stage. Lull has never sat there', on: ['booth:row'], then: '“Oh,” says Lull. “It goes all the way to the back”' },
  ],
}
const WAY_HOME: Quest = {
  id: 'river', chapter: 'After you', name: 'The long way home', after: ['booth'],
  say: 'The gold went out behind you. It doesn’t matter, because there is no fence.',
  steps: [
    { say: 'There are six of you, and one ship. Tilda is counting seats, in front of the stage', on: ['land:river'], then: 'Somebody has to sit on the trash can. Tilda has asked you for one thing, and it is on the way' },
    { say: 'Walk with her, to the last house by the river', on: ['river:gate'], then: 'It used to be an inn. There is a lamp on in the window, and somebody moves about behind it, with a ladle' },
    { say: 'Stand with her', on: ['river:lamp'], then: 'The lamp goes out' },
    { say: 'It is getting cold. Go back to the ship with her', on: ['river:back'], then: 'She doesn’t say anything until you are back at the ship. Then she says that it was a nice garden' },
  ],
}
export const ENCORE: Quest[] = [GILD, OPENS, SONG, BOOTH, WAY_HOME]
/** Whether Tilda is at home again. */
export const back = (s: Pick<Story, 'done'>) => s.done.includes(WAY_HOME.id)

/** The one world that is behind the fence. No ship, no ring and no door gets there, until somebody has opened it. */
export const fenced = (s: Pick<Story, 'done' | 'at'>, on: string) => on === 'exo' && !s.done.includes(OPENS.id) && !s.at[OPENS.id]?.[0]
/** What one is told who tries. */
export const TURNED = 'There is a fence in between, and it turns everybody around'

// ---------- gold ----------
/** How each of them runs, as no two are alike. fast: how much of its tube goes in a second. after: what comes of it once its tap is shut, up or down, and in how long. */
export const POURS: Record<Drop, { fast: number; after: number; say: string }> = {
  red: { fast: 0.085, after: 0, say: 'It comes in spurts' },
  orange: { fast: 0.07, after: 0.07, say: 'It climbs back up again when you shut it' },
  yellow: { fast: 0.06, after: 0, say: 'It only runs while somebody looks at it' },
  green: { fast: 0.07, after: -0.06, say: 'It goes on for a bit, whatever the tap says' },
  blue: { fast: 0.05, after: 0, say: 'It does what it is told' },
  purple: { fast: 0.06, after: 0, say: 'It boils off by itself, very slowly' },
}
/** Where the brass ring is on a tube, from 0 to 1, how far off counts as level, and how full one is to begin with. */
export const LEVEL = { at: 0.66, off: 0.032, full: 0.93 } as const
/** How much purple loses in a second, all by itself. */
export const BOILS = 0.0016
export const level = (high: number) => Math.abs(high - LEVEL.at) <= LEVEL.off
/** How fast one runs right now, with its tap open. seen: whether somebody looks at it. */
export const flow = (d: Drop, time: number, seen: boolean) => POURS[d].fast * (d === 'red' ? (time % 0.9 < 0.4 ? 2.2 : 0) : d === 'yellow' ? +seen : 1)
/** What one does in the first night: one of them wants to be more than the others. */
export const PUSHES: { of: Drop; lines: string[]; yes: string; no: string } = {
  of: 'red', lines: ['It is one in the morning. The needle twitches, and the lid begins to knock. Something in there wants to be more than the others.', 'You look into the round window. Which one do you let a spoonful of out?'],
  yes: 'You let a spoonful of it out. It hisses, and then it goes back to the others.', no: 'That one is asleep. The lid knocks again.',
}
/** And in the second one, when nothing is wrong. Any of them will do. */
export const LONELY = {
  lines: ['It is three in the morning. Nothing is wrong. It has only stopped bubbling.'],
  options: ['Tell it about your day', 'Hum something', 'Say nothing, and stay'],
  replies: ['You begin with the laundry. Around the moon it starts to bubble again.', 'You don’t know where you have it from. It bubbles along, a little late.', 'You move the chair a bit closer. After a while it bubbles again.'],
} as const

// ---------- the bar ----------
export const [TILDA, GUARD, LULL] = ['Tilda', 'The largest of the guards', 'Lull']
/** Somebody says something, and one says something back. Each answer has one of its own, and all of them will do. */
export type Talked = { who: string; lines: string[]; options: string[]; replies: string[] }
export const BAR: Record<'tilda' | 'nearly' | 'guard' | 'gun' | 'up', Talked> = {
  tilda: { who: TILDA, lines: ['You took your time.'], options: ['Sit down next to her'], replies: ['She has kept a stool free. There is a paper napkin on it, and it says TAKEN.'] },
  nearly: { who: TILDA,
    lines: ['That night, in your street. I could have been gone. One step. I nearly did.', 'I’d had all the way home to tell you what I was going to do. I told you about the soup.'],
    options: ['“I would have come with you.”', '“You could have said something.”', '“It was good soup.”'],
    replies: ['“I know,” she says. “That’s why I didn’t ask.”', '“Yes,” she says. Then, after a while: “I’m better with doors.”', 'She laughs, and then she doesn’t. “It was,” she says. “It was very good soup.”'] },
  guard: { who: GUARD,
    lines: ['“They’re nice, you know,” says Tilda. “All three of them. I like them very much. I asked them to turn around eleven times.”', '“I passed it on,” he says. “Every time. I never thought of calling somebody else.”', '“I’ve thought about it every day since.”'],
    options: ['“She says that she likes you.”', '“Who would you call?”', 'Push the peanuts over'],
    replies: ['“She has told us,” he says. “That’s the worst of it.”', 'He thinks about it. “You,” he says. “I’d have called you. I hadn’t got the number.”', 'He takes one. He turns it over for a long time before he eats it.'] },
  gun: { who: TILDA,
    lines: ['Is that mine? No. Mine rattles. What have you got in there?', 'She turns it over, twice, and doesn’t say anything for quite a while.', '“All six,” she says. “As much of each.”', 'Did you bring salt?'],
    options: ['“Yes.”'], replies: ['It goes onto the peanuts. She hands them along the bar.'] },
  up: { who: TILDA,
    lines: [
      'Home? Yes. In a minute. There’s somebody up there.',
      'When I say good night the lights go down, over my street and no other. Slowly, so that I can find my slippers. Every night since I came. I’d like to say thank you.',
      'And there was a family, right behind me. Two tired ones, and a small one with one shoe. They’d like to go home as well, but that fence only opens from up there.',
      'So I’ve given them an address for when it does. Your hall. I said, there’s always a chair left over. I said, look for the lamp.',
    ],
    options: ['“How does one get up there?”'], replies: ['“One doesn’t,” she says. “They say that it takes the whole song. Everybody knows it, and I can’t find anybody who knows how it ends.”'] },
}

// ---------- the song ----------
/** Whom one asks, where they stand, and in which hour that is. shape, skin and what they wear are those of the city. */
export const SINGERS = [
  { id: 'late', name: 'Somebody on their way home', hour: 'Midnight', x: -47, z: -34, shape: 'hood', skin: '#8a7ad0', wear: '#2f3a5c', line: 'The one that goes… yes. And then it goes… no. That’s where we always laugh.' },
  { id: 'early', name: 'Somebody with the first bread', hour: 'Morning', x: 96, z: -96, shape: 'block', skin: '#ffb98a', wear: '#2f9a93', line: 'My grandmother sang it over the dough. Up to there. Then she put it in the oven.' },
  { id: 'last', name: 'Somebody who sweeps the boards', hour: 'The end of August', x: 380, z: -88, shape: 'stilt', skin: '#8fd66a', wear: '#e07a3a', line: 'Oh, I know that one! Everybody knows that one! It goes up to there, and then it’s over. Isn’t it?' },
] as const
/** What it is like to sit still for once. */
export const PIER: string[] = ['The sun sits on the water, and has no plans. Somebody walks past behind you, humming. They stop where everybody stops.', 'Nobody laughs out here. So it goes on for a moment, in your head.', 'You have heard that before. On a lawn, out of a leaf blower, before you knew that there was anything to know.']
/** What Tilda says before it, and after. */
export const DUET = ['I can’t sing, by the way. I thought I’d mention it.', 'On the beat, and not too fast. They’ve been waiting for a while.']

// ---------- up there ----------
export const HELD: Said[] = [
  [LULL, [
    'Oh. Is it after supper?',
    'There was to be a fence, on the night of the peace. One can’t shut a thing like that from the inside. Somebody had to stay out here and hold it, and I had a hand free.',
    'I think that each of the others thought that one of the others had said so.',
  ]],
  [LULL, [
    'So I do the lights, since I’m here. And I write to people. It goes out through the crack, and arrives whenever it likes.',
    'One doesn’t listen to a stranger, so I do it in their own hand. I hope that was all right.',
  ]],
  [TILDA, ['You’re the one who finds my slippers.']],
]
export const LET: [say: string, answer: string][] = [
  ['“You can let go now.”', 'There are people behind it. I look at them every night. They’re all so small, and they leave their lights on.'],
  ['“We know. We’re some of them.”', 'I would like to open it. I’ve wanted to for a long time. It takes two.'],
]
export const HAND: Said[] = [
  [LULL, ['Lull takes the hand off the handle, and looks at it, and doesn’t know where one puts it.']],
  [TILDA, ['Tilda takes it. “How do you do,” she says.']],
]
export const ROW: Said[] = [
  [LULL, ['I’ve only ever seen it from above.', 'Who does the lights, if I’m down here?']],
  [TILDA, ['Let’s see.']],
]
/** What Tilda says about seats, before one leaves. */
export const SEATED: Talked = { who: TILDA, lines: ['You, me, those three, and Lull. That’s six. There are four seats, and a trash can.', 'It’s clean. I’ve looked.', 'Could we stop on the way? It isn’t far. There’s something that I’ve been meaning to do.'], options: ['“Of course.”'], replies: ['She has a piece of paper in her hand, folded very small.'] }

// ---------- the village ----------
/** On the way there, one after the other, as one walks. */
export const WALK = ['“I’ve been writing it for about thirty years,” says Tilda. “It’s only the one page.”', '“They had their coats on it,” she says. “On the ring. In the hallway. I think they’d thought that it was for that.”', '“It used to be an inn,” she says. “I looked it up. They’ve only taken the sign in.”']
/** What one can say at the gate. None of them changes it, and she doesn't mind any of them. */
export const GATE: Talked = { who: TILDA, lines: ['Tilda unfolds the paper, and folds it up again. It is getting cold. There is a path, and a door, and it isn’t a strong one.'], options: ['“We could knock.”', '“We could leave it on the step.”', 'Say nothing'], replies: ['“It’s out,” she says.', '“Then they’d have it,” she says. “Whether they wanted it or not.”', 'She nods, as if you had.'] }
export const THEN = '“Well,” says Tilda. “That’s that, then.”'
export const GARDEN = '“It was a nice garden,” says Tilda'

/** The places look after what is done in them. This only says where to go next. */
const own = (x: number, z: number, y?: number): Task => ({ do: 'own', spot: [x, z], ...(y !== undefined && { y }) })
/** Where it all is in the city, in feet: the stools, the end of the pier, the microphone, where the ladder comes down, the front row, and how high the window is. */
export const SPOTS = { bar: [0, -135.6], guard: [5.4, -135.6], pier: [676, -84], stage: [0, -398.4], ladder: [25, -391], row: [0, -377.4], booth: 280 } as const
/** The village, in feet: where one lands, where she stops, and the house behind it. */
export const VILLAGE = { ship: [0, 66], gate: [-8, -150], house: [-14, -196] } as const
const city = { on: { site: 'exo' }, name: 'Allhours', say: 'It has never closed', props: [], folk: [] }
export const ENCORE_STOPS: Stop[] = [
  { ...city, quest: 'exo', tasks: { ...Object.fromEntries(['tilda', 'nearly', 'gun', 'up'].map((k) => [`exo:${k}`, own(...SPOTS.bar)])), 'exo:guard': own(...SPOTS.guard) } },
  // the three are marked by the place, as each of them is somewhere else
  { ...city, quest: 'encore', tasks: { 'song:ask': own(0, -56), 'song:pier': own(...SPOTS.pier), 'song:sing': own(...SPOTS.stage), 'song:back': own(...SPOTS.stage) } },
  { ...city, quest: 'booth', tasks: { 'booth:up': own(...SPOTS.ladder), ...Object.fromEntries(['lull', 'let', 'open'].map((k) => [`booth:${k}`, own(0, SPOTS.stage[1], SPOTS.booth)])), 'booth:row': own(...SPOTS.row) } },
  { ...city, quest: 'river', tasks: { 'land:river': own(...SPOTS.row) } },
  { on: { site: RIVER.site }, quest: 'river', name: 'By the river', say: 'The last house used to be an inn', props: [], folk: [], tasks: { 'river:gate': own(...VILLAGE.gate), 'river:lamp': own(...VILLAGE.gate), 'river:back': own(...VILLAGE.ship) } },
]
