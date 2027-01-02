/**
 * How something gets founded, by accident. Nine people who each have "the original" of the same paper meet in a room that comes in crates, and
 * have to put it up first. The table in it only stands if all of them push at the same moment, and that works so well that somebody asks when
 * the next meeting is. Much later you find out that everybody out there had a table like it once. Rules and words only: what the places look
 * like and what has to be made is in docs/progression.md, under "One more chair". They wait for their switch in BUILT (journey.ts).
 */
import type { Letter } from './mail'
import type { Quest } from './story'

export const HARK = 'Hark'
const GUS = 'Gus'

// ---------- where ----------
/** Where the nine meet. Everything that names the place takes it from here, so moving it means changing this and nothing else. */
export const SPOT = {
  /** The shore of Martin Peninsula, a few feet over the sea. No country has ever claimed this part of the continent, and nobody lives there. */
  at: [-74.0269, -113.817] as [number, number], name: 'Antarctica',
  why: 'Nobody will meet in anybody’s capital now. So we have asked for a room in Antarctica. No country has ever claimed that corner. I looked it up twice, since I did not believe it. Nobody there is anybody’s guest.',
  arrive: 'Your blue door opens inside a crate. You push the lid off, and there is ice as far as you can see, a gray sea with more ice on it, and nine people with one shovel',
  bench: 'Sit down on a crate outside with Gus, and look at the sea. He has brought his lunch',
  glove: 'the snow',
} as const
/** Why it isn't the real one, which is the first thing anybody asks. */
export const WHY_NOT = 'Why not the United Nations? They are good at it, and that is the trouble. Everything there gets written down, in six languages, for everybody to read. Nine places would have to say in public that they each have the only one. This meeting is in nobody’s calendar.'

// ---------- the table ----------
/** Everybody who is there: the people you have met on the way, or know by mail. copy: which of the nine they have brought. */
export type Delegate = { id: string; copy: number; name: string; /** What they have heard, and from whom. It goes around in a circle, so nobody began it. */ heard: string; /** Why their piece of the table goes first. */ first: string; /** Something they say while they work. */ talk: string }
/** In this order the pieces fit: each edge is crooked, and only one other goes with it. It is round, so it doesn't matter where you begin. */
export const DELEGATES: Delegate[] = [
  { id: 'washington', copy: 9, name: 'The archivist from Washington', heard: 'Somebody went behind the postcards in our gift shop, and never came out. London says that it must have been a portal. I asked at home whether it is us. They said that it was a very good question.', first: 'Mine goes first. It is the one that people know.', talk: 'I have never seen ours without glass in front of it. I am holding it with my hands. Please nobody sneeze.' },
  { id: 'maros', copy: 1, name: 'The guide from Maros', heard: 'I heard it in Rome. I have slept in the cave since then. It has one way in. I counted.', first: 'Mine is the oldest. But I can hold it for a while. It isn’t heavy.', talk: 'I have only got a photo with me, from before the water. The original is a cave.' },
  { id: 'tokyo', copy: 7, name: 'The clerk from Tokyo', heard: 'Alexandria told me. I have asked our ministry, in writing. They answered the same day. That has never happened before.', first: 'Mine can wait. I would only like it noted that I was here before everybody.', talk: 'Ours is a copy. We have always said so. It is very restful.' },
  { id: 'andes', copy: 5, name: 'The keeper of knots from the Andes', heard: 'Uruk told me. Where I live one sees for a day who is coming. With such a thing one sees nobody. I have hung up a bell.', first: 'Each piece holds up the next one. It is how we build bridges. So mine goes first, and also last.', talk: 'That is not a knot. Give it to me. THAT is a knot.' },
  { id: 'london', copy: 8, name: 'The clerk from London', heard: 'Tokyo has heard that somebody has a portal. I did ask our people. They put the kettle on, and talked about the weather.', first: 'After you. No, really. As long as it is clear that ours would have been first.', talk: 'I am holding a cable with Washington. We have not talked since the recent unpleasantness. They are rather nice.' },
  { id: 'giza', copy: 3, name: 'The guard from Giza', heard: 'The Andes told me. I sit next to a door all day, and nobody has ever come through it. Since I heard that, I sit on the other side.', first: 'Mine belongs to somebody who can’t ask. So I am asking.', talk: 'It is very quiet here. I like it. I work with the dead, and this is quieter.' },
  { id: 'uruk', copy: 2, name: 'The excavator from Uruk', heard: 'Maros wrote to me. Nobody makes a thing like that without a receipt. I have looked through ours. One page is missing.', first: 'Mine was first. I have the receipt.', talk: 'Somebody should write down who has which screw. It is how writing began. I am not joking.' },
  { id: 'line', copy: 6, name: 'Somebody who was in line in Rome', heard: 'Somebody from Washington said it, in line, two places ahead of me. I have locked my bathroom window. I live on the fifth floor.', first: 'I have been in line since the year 80. If I am ever going to be first, then today.', talk: 'And when it is up, do I get a chair? A whole one?' },
  { id: 'alexandria', copy: 4, name: 'The librarian from Alexandria', heard: 'Giza told me. We have a file on it, under P. It is empty. Somebody has borrowed what was in it.', first: 'Mine is filed under A.', talk: 'The instructions have no words in them. I have read them three times. They are the best book I know.' },
]
/** Whether a piece fits at some place of the round table, with what lies there so far. The first one may go anywhere, the others next to one that is there. */
export function fits(places: readonly (string | null)[], id: string, at: number): boolean {
  const n = DELEGATES.length
  if (places[at] || places.includes(id)) return false
  const no = (o: string) => DELEGATES.findIndex((d) => d.id === o)
  const [left, right] = [places[(at + n - 1) % n], places[(at + 1) % n]]
  if (!left && !right) return places.every((p) => !p)
  return (!left || (no(left) + 1) % n === no(id)) && (!right || (no(id) + 1) % n === no(right))
}
/** Each piece has one leg, so none of them stands alone. What they say when somebody lets go too early. */
export const TOO_EARLY = ['“You were going to wait for us,” they say. They were all going to wait for each other', 'It stands. It doesn’t. London says “after you” to the floor', 'Eight pushed, and one was looking at the sea. It is a good sea']
/** How far apart everybody may be with it, in seconds. Generous: it is about doing it together, not about being quick. */
export const TOGETHER = 1.2
/** The one sentence that they sign. */
export const PROMISE = 'Nobody walks through a door with a weapon.'
/** How it comes to that: who says what. Nobody in particular is all nine, at the same moment. */
export const SIGNING: [who: string, all: string[]][] = [
  ['giza', ['It is short. I say it at work, every morning, to everybody.', `“${PROMISE}”`]],
  ['london', ['Any door?']], ['giza', ['Any.']],
  ['washington', ['We haven’t got such a thing, of course.']],
  ['', ['We haven’t got such a thing, of course.']],
  ['uruk', ['Then it costs nothing.']],
]
export const SIGN = 'Sign, for everybody who isn’t here'
/** What wants to be done before anybody can sit down. In any order. */
export const BUILD: { id: string; say: string; then: string }[] = [
  ...['The wall with the door', 'The wall with the large window', 'The wall with the small window', 'A wall. It is only a wall', 'The wall that hums a little', 'The last wall. It fits, if everybody breathes in'].map((say, i) => ({ id: `wall${i + 1}`, say, then: 'It clicks. Somebody cheers, and pretends that they coughed' })),
  { id: 'heater', say: 'The heater only runs while somebody holds each end of its cable', then: 'Washington takes one end, and London the other. It runs. They will have to stand next to each other all evening' },
  { id: 'kettle', say: 'The kettle goes on the stove, and snow goes into the kettle', then: 'Tea. It takes a lot of snow. Nobody had told anybody that' },
]

/** What gets said in between, while something doesn't fit, blows away or waddles off. again: on later visits, by id of DELEGATES. */
export const ASIDES: { wrongWall: string[]; dropped: string; wrongPlace: string[]; screwWalk: string; penguinDark: string; sheet: [name: string, held: string]; patch: string; again: Record<string, string> } = {
  wrongWall: ['That edge doesn’t fit that gap. It looks at you as if it had told you so', 'Not this gap. It would leave a very thin window that nobody ordered', 'It nearly fits. That is what everybody said about the last meeting'],
  dropped: 'The wind takes it. It lies in the drift over there, quite happy',
  wrongPlace: ['“That is somebody else’s edge,” they say, and hand it back with both hands', 'It doesn’t fit there. “Mine is older than that,” they say', 'The two edges look at each other. No. You get it back, with an apology to the piece'],
  screwWalk: 'It walks off a bit, and stops, and looks at the crate. The crate is for sitting on',
  penguinDark: 'The sun doesn’t come up for weeks now, and it has no business being here. It has brought the screw all the same',
  sheet: ['Instructions, one sheet', 'One sheet, and not one word on it. What is still missing has a box around it. There is a chair too many in the last picture'],
  patch: 'This bit of bare rock is made up. The rest of the coast is really there',
  again: {
    washington: 'Ours is back behind its glass. I look at it differently now. Please don’t tell it.',
    maros: 'I have shown the cave the photo of all of you. It seemed only fair.',
    tokyo: 'I was here before everybody again. I have made a copy of that.',
    andes: 'Somebody has retied the heater. It was you. It is all right. I have tied it again.',
    london: 'After you. I have been saying that to Washington since breakfast. We are both still outside.',
    giza: 'I told him about it, at work. He took it well. He takes everything well.',
    uruk: 'I have written down who has which screw. Somebody has two. I am not saying who.',
    line: 'I have got a chair. I still get up now and then, and stand behind it. One misses it.',
    alexandria: 'I have filed the instructions under A. Everything is under A now. It saves so much walking.',
  },
}

// ---------- the board ----------
/** One sentence with three gaps, on the back of the instructions, and what there is to put in each. The same at both tables, as it is the same trouble. */
export type Board = { lead: string; gaps: [string[], string[], string[]] }
export type Pick3 = [number, number, number]
export const BOARD: Board = { lead: 'We lend', gaps: [['the original', 'a copy', 'what we have'], ['once the others have', 'in order of age', 'all at the same moment'], ['for good', 'for a week', 'until lunch']] }
export const BOARD_OUT: Board = { lead: 'We say', gaps: [['who began it', 'that we are sorry', 'what we owe'], ['once the others have', 'in order of age', 'all at the same moment'], ['for good', 'for a week', 'until lunch']] }
export const read = (b: Board, [a, c, d]: Pick3) => `${b.lead} ${b.gaps[0][a]}, ${b.gaps[1][c]}, ${b.gaps[2][d]}.`
/** Whoever can't say yes to a word, and why. Which gap, and which of the three in it. */
export type No = { who: string; gap: 0 | 1 | 2; word: number; say: string }
export const NOES: No[] = [
  { who: 'washington', gap: 0, word: 1, say: 'A copy? People come from very far to see it. I won’t be the one who tells them.' },
  { who: 'london', gap: 1, word: 1, say: 'In order of age. So we would come last but one. How very interesting.' },
  { who: 'tokyo', gap: 0, word: 0, say: 'It is not the original. We would have to correct the minutes. In red.' },
  { who: 'line', gap: 1, word: 0, say: 'Once the others have? I have been behind the others since the year 80.' },
  { who: 'andes', gap: 2, word: 0, say: 'For good, no. We need it in June. We need it every June.' },
  { who: 'alexandria', gap: 2, word: 1, say: 'For a week. That is what we said to Athens.' },
  { who: 'giza', gap: 0, word: 0, say: 'The original belongs to somebody who is asleep. I can lend what I have been given to look after.' },
  { who: 'uruk', gap: 2, word: 0, say: 'For good is not a loan. I would need another form for that. I would need another tablet.' },
  { who: 'maros', gap: 0, word: 0, say: 'The original is a mountain.' },
]
/** The same out there, by people. Everybody is right about something here as well. */
export const NOES_OUT: No[] = [
  { who: 'hulk', gap: 0, word: 0, say: 'Who began it? I only know who carried it. We would be here until spring.' },
  { who: 'moth', gap: 0, word: 1, say: 'Sorry is a small word for nine villages. We would like to say what we did, if somebody lets us finish.' },
  { who: 'lizard', gap: 1, word: 0, say: 'The last time we waited for the others, it was winter for eleven years.' },
  { who: 'mycel', gap: 1, word: 1, say: 'In order of age we would be first, and it takes us a season to say one word. You would miss lunch.' },
  { who: 'chins', gap: 2, word: 0, say: 'For good? There is a bill. One can’t say a thing for good while there is a bill.' },
  { who: 'elf', gap: 2, word: 1, say: 'A week has eight days here, and seven at the guest’s. There would be a dispute by Tuesday.' },
]
/** Who says no to it as it stands. */
export const against = (all: No[], at: Pick3) => all.filter((n) => at[n.gap] === n.word)

// ---------- the headset ----------
/** What is on the headset at the first meeting. Eleven of them are on the card. The nine have put an ad in the paper for an interpreter, and the one who answered it is very good. */
export const CHANNELS = [
  'Washington, slowly', 'London, with regret', 'Tokyo. There is a pause in it, and the pause is translated as well', 'Rome, about lunch', 'The Andes. Whoever does it is smiling', 'Alexandria, with footnotes',
  'Giza, very quietly', 'Uruk, and somebody is adding something up', 'Maros. It is mostly about the weather in the cave', 'Music, for whoever is waiting', 'The kettle',
  'Somebody says all of it again, in words that you have never heard, and with a very good voice',
]
export const TWELVE = CHANNELS.length - 1

// ---------- the bench ----------
/** What a mailman knows. He never says who they are, since he doesn't know, and he knows nothing of a war, or of what is held up there. */
export const BENCH = [
  'Sit down. Not on that one, that one has the good cups in it.',
  'Thirty-one years I have had this round. Agnes had it before me, and she had it from a man with a horse. There is a book that goes with it, with every address. Some of them are on no map. I don’t mean new streets. I don’t think they are on earth.',
  'You know how some letters come before they are sent? I tell people it’s the sorting machine. It isn’t. Wherever those come from, a week has eight days, so their calendar and ours don’t match. Nobody has gone back in time. I wouldn’t carry mail for people like that.',
  'So somebody lives out there. I don’t know who. I know that they write, and that they use nice paper.',
  'And the interpreter in there? Whenever anybody on earth looks for an interpreter, for a big meeting, there is an answer in my bag the next morning. Same paper every time, and it’s warm. For as long as I have had the round.',
  'So I think they are from there. They sit in the back, and on channel twelve they say all of it again in their own language, so that somebody can write it down. They have heard every speech we ever made. And they still hold the door for people.',
  'I said good morning once. They said good morning back, and it was my voice. An interpreter only says what somebody else has said. So don’t be hurt if you get no answer. It’s not unfriendly. It’s the job.',
  'What bothers me is the book. Every address has a tick behind it, for every letter that ever came. One line has none. “Next door. One letter. For all of them.” That’s us. Everybody on earth. Somebody was going to write to all of us, and the letter never came.',
  'It is the only delivery that this round has ever missed. I look in the bottom of the bag every night. You would too.',
  'What I get for up there goes to Florida, and up with the rocket. And if that thing takes my mail, it can take you. There’s somebody you should meet. It’s a long way up.',
]
export const BENCH_ASKS: { ask: string; say: string }[] = [
  { ask: 'Are we in trouble?', say: 'With whom? No. I have carried bills, and I have carried birthday cards, and you get a feeling for it. This was somebody who wanted to say good day.' },
  { ask: 'Why have you never told anybody?', say: 'I told the depot, in 1998. They gave me a new sorting machine.' },
  { ask: 'Does Tilda know?', say: 'Tilda thinks that they are listening to her. Leave her that. She has a hat for it.' },
]
/** Tilda, when she hears of it. She is wrong about it, and she gets braver. */
export const TILDA_HEARS = [
  'GUS told you? The mailman? Eleven years I worked for that Office, and the MAILMAN knows?',
  'I have always said that somebody is listening. To me, mostly. That is what the hat is for. I am going to need a second hat.',
  'No. Do you know what? If they have been listening for that long, then they have heard me sing. It can’t get any worse. I am taking it off. For a minute.',
]

// ---------- who comes next ----------
/**
 * The one rule: there is always one more chair than people. Whoever you have helped may turn up, and then a letter says so. Who has a chair is
 * read off the quests that are done, so nothing of it is saved. Nobody out there comes all the way for it: they ask to have a chair kept.
 */
export type Guest = { id: string; /** The quest that they know you from. */ after: string; who: string; /** What the room has since then. */ brings: string; from: string; text: string[] }
export const GUESTS: Guest[] = [
  { id: 'crew', after: 'launch', who: 'Somebody from the rocket crew', brings: 'A second heater', from: 'The archivist from Washington', text: ['Dear all concerned, somebody from the launch came by on their day off. They have brought a heater that runs by itself.', 'London and I have put the cable away. We have kept it, though. We thought that you should know.', 'There was one more chair in the crate. We are ten now, so we looked again, and there is still one more.'] },
  { id: 'listener', after: 'far', who: 'Somebody in a coat', brings: 'A radio', from: 'The clerk from Tokyo', text: ['Somebody came in a coat and sunglasses, sat down in the back, and listened. They said that you had met, somewhere quiet.', 'They have left a radio. It gets nothing at all, very clearly. Giza is delighted.'] },
  { id: 'cook', after: 'layover', who: 'The cook of the Layover', brings: 'A soup pot', from: 'The librarian from Alexandria', text: ['There was a pot in the mail. It is warm, and it has been under way for a while. The card with it says: KEEP ME A CHAIR. I CAN’T GET AWAY.', 'We don’t know the language, but the interpreter read it out. Where do you go when you are not here?', 'We have kept them a chair. Nobody minds. It is very good soup.'] },
  { id: 'rover', after: 'dust', who: 'A machine on Mars', brings: 'A photo of our own sky, from outside', from: 'The keeper of knots', text: ['Uruk asked whether a machine gets a chair. We have talked about it until lunch.', 'It was told to work for ninety days, and it went on for fourteen years. It gets a chair. We have put it by the window.'] },
  { id: 'walker', after: 'evening', who: 'Somebody who walks', brings: 'A longer tablecloth', from: 'The guard from Giza', text: ['Somebody has written that they would like a chair, and that they can’t sit down. They are walking next to a sunset.', 'So we have put theirs outside, facing west.'] },
  { id: 'pluto', after: 'census', who: 'Somebody from Pluto', brings: 'A vote', from: 'The clerk from London', text: ['Pluto has asked whether it may have a chair. It has enclosed a form, filled in nine times.', 'We held a vote, and this time somebody had asked them first. It was nine to nothing. They have sent the form back with a heart on it.'] },
  { id: 'desk', after: 'downstairs', who: 'Reception, from Downstairs', brings: 'A lamp that never goes out', from: 'Somebody who was in line in Rome', text: ['Somebody from a front desk far below wants a chair. They have never sat on the other side of a desk.', 'I know how that is. I have given them mine, and taken the next one. There is always a next one! I still go and look.'] },
]
export const seated = (s: { done: readonly string[] }) => (s.done.includes('concern') ? GUESTS.filter((g) => s.done.includes(g.after)) : [])
/** People and chairs, not counting you. */
export const chairs = (s: { done: readonly string[] }) => (s.done.includes('concern') ? DELEGATES.length + seated(s).length + 1 : 0)
export const GUEST_LETTERS: Letter[] = GUESTS.map((g) => ({ id: `chair-${g.id}`, after: g.after, from: g.from, title: 'One more chair', text: g.text }))
/** After Tilda is gone. It never says who has her, since nobody at the table does. */
export const DENIES: Letter = { id: 'nine-deny', after: 'gone', from: 'The guard from Giza', title: 'It wasn’t us', text: ['Dear all concerned, Gus has told us about the hat on your fence.', 'I have asked each of the nine whether it was them. It wasn’t. All nine said so, and they said it very quickly.', 'We have signed one sentence. I have looked at it again. It is still a good one.', 'There is a chair here with nobody on it. I have left the light on.'] }
/** Once you are out in the open universe: for whoever you meet there. */
export const AFTER_EXO = 'You tell them about the table. They ask whether there is a chair left. There is.'

// ---------- the other table ----------
/** What the others out there use for a tray, each on a machine's knee of their own. They are pieces of one table, and nobody has noticed for 300,000 years. */
export const TRAYS: { who: string; say: string }[] = [
  { who: 'hulk', say: 'This? It is a tray. It has always been a tray. It has a very odd edge for a tray.' },
  { who: 'moth', say: 'We thought that it was a wing.' },
  { who: 'lizard', say: 'It is what was left of the furniture. We burned the rest, the winter that went on.' },
  { who: 'mycel', say: 'We remember it. It was one tree. We have been meaning to mention it.' },
  { who: 'chins', say: 'I have a bill for it. It says: one ninth of … I can’t read the rest. There is soup on it.' },
  { who: 'elf', say: 'It has been on our wall. It was labeled as a shield.' },
]
/** Who began the war, if one asks them. All of it is true. What happened is in docs/lore.md, under the Wanting and the War of the Latch. */
export const BEGAN: Record<string, string[]> = {
  hulk: ['Not us. We were carrying somebody’s wardrobe. When we put it down there was a war.'],
  moth: ['They did. There were nine villages in between, and nobody saw it coming.', 'We kept the lamps there. We had put them out, to save the oil. We don’t shout that part.'],
  lizard: ['They did. We were four million, and we were cold, and they wanted the door shut.'],
  mycel: ['They did. They made a door in our mother, and carried her out through it, for eleven winters.', 'Nobody had asked. They say they had. Nobody here speaks that.'],
  chins: ['It was the tone. Somebody used a tone.'],
  elf: ['We have it in writing that it was them. They have it in writing that it was us. It is the same paper.'],
}
/** What is said around the row while one goes about it. */
export const ROWS = {
  before: 'Nobody sits on that one. They say that it is for somebody who is gone',
  greeter: ['Name, please. And who sent you. I have to write something down.', '“All concerned.” And below that: “Nobody walks through a door with a weapon.”', 'We had one like that. Who has broken yours?'], you: 'None of them. They say.', ours: 'Yes. Ours too.',
  lend: 'Take it. It will want to be back by lunch.',
  wrong: ['It nearly fits. That is how the last war went', 'That is somebody else’s edge', 'It fits everywhere but there'],
  cart: 'Somebody is coming down the row. One after the other they stop talking', off: 'Nine pieces, a kettle, and a note: “Until lunch.”',
  early: ['Somebody was still chewing', 'Six pushed, and one held a speech', 'It stands. It doesn’t. Everybody looks at somebody else'],
  late: 'It gets late. Nobody goes home',
  // as long as there is no next session in the game, it says so
  more: 'To be continued. The next session is about us, and it is still being written',
  sit: 'It is the right height. Somebody has thought about that',
  next: ['There is soup', 'The next one is in your hall. The invitation is still being written', 'I have written it down twice'],
  again: ['There is soup', 'We are at the minutes of last time. It is going very well', 'Somebody has asked for the salt, and somebody has passed it. It is in the minutes'],
}
/** The letter that Gus's round has missed. Somebody wrote it on the evening before their people disappeared, and there was no stamp on it. */
export const LATE_LETTER: Pick<Letter, 'from' | 'title' | 'text'> = {
  from: 'N., Introductions. Next door to you', title: 'Tomorrow, if it suits you',
  text: ['Good day. We are from next door.', 'We would like to come over tomorrow, if it suits you. Please don’t cook. We have a soup on.', 'There are a hundred and six others who would like to meet you. We will do it slowly.', 'If it doesn’t suit you, just let the fire go out for once. We can see it from here. We have been able to see it for quite some time.'],
}
/** What Hark has to say. It is the first time that it is not somebody else’s. */
export const SPEECH = [
  '“Mister Chairman.” “Honored guests.” “I will be brief.” No. None of those are mine.',
  'In 1951 somebody on earth dug up a gate, and it rang up there. I was sent to listen. I have written everything down twice: once for them, and once to be handed in.',
  'It has all been handed in. You could have read it at any time. I think that somebody has read the parts with soldiers in them.',
  'There are soldiers in it. I’m not going to say that there aren’t. There is also half a slip of paper that they couldn’t read, and they kept it for fifty thousand years, in case somebody came back for it.',
  'And then nine of them, who don’t trust each other, put up a table in the snow. It had one chair too many. Nobody had told them about ours. I have looked for it in the minutes.',
  'They signed one sentence there. One of them has broken it. I have written that down as well.',
  'So there is a point for the next session, and it is them. I would like it to be in their hall, and I would like them to be in the room. That is what I wanted to say. That was me.',
]
/** And then only to you. They may still only say what somebody else has said. */
export const WHISPER = ['There is somebody who ought to be there too. I know where she is, and I’m not allowed to say so. I may only say what somebody else has said.', '“No gate goes there.”']
/** What stands on the board on Fallow from then on. */
export const NEXT_UP = ['NEXT:', 'EARTH, IN THEIR OWN HALL']

// ---------- the quests ----------
export type Hall = 'concern' | 'fallow' | 'headset'
/** What is written on one's chair out there. It was asked for on Fallow once, and will be again at the next session (docs/progression.md, The second summit). */
export type Seat = '' | 'map' | 'blank'
export const concern = (from: string): Quest => ({ id: 'concern', chapter: 'To whom it may concern', name: 'One more chair', after: ['orange'], from,
  say: 'Nine people each have the same old slip, each with another mistake in it, and each says that theirs is the original. Get all nine onto one table.',
  hello: ['A ball, with something marked on it! And your two tracings can’t agree on what. But you have said it yourself: everybody was wrong somewhere else. So where one of them is wrong, eight are right. We need all nine, on top of each other, with a light behind them.', 'I have written to them. All of them have said yes, as soon as the others have. And there is something else. Each of the nine has heard that somebody has a portal, one that can be carried. One steps in here, and steps out in somebody’s bedroom. We don’t comment on that. I’m not looking at your jacket while I don’t.', WHY_NOT, SPOT.why, 'The room comes in crates. I am sure that it is easy. You will arrive in one of them. If anybody asks, you came by boat. They are all bringing salt. I don’t know who has started that.'],
  steps: [
    { say: `Take the tour to ${SPOT.name}`, on: ['visit:concern'], then: `${SPOT.arrive}. They stand in a circle. It takes a while until you see why: nobody wants to have anybody behind them` },
    { say: 'Help them put up the room: carry the six walls to where they fit, get the heater going, and put the kettle on. In any order', on: ['concern:build'], many: BUILD.length, then: 'Six walls, one stove, tea. The instructions have only pictures and no words, and so far they are the only thing that everybody agrees on' },
    { say: 'The table comes in nine pieces, and everybody holds one. Show each of them where their crooked edge fits', on: ['concern:place'], many: 9, then: 'Everybody stands in a circle, and everybody is sure that their piece goes first. Each has only one leg. Whichever goes first falls over' },
    { say: 'Nobody can go first, so all of you have to push at the same moment. Count to three', on: ['concern:push'], then: 'It stands. Nobody says anything. Then Rome asks whether we can do that again' },
    { say: 'One screw is missing. A penguin has it. Sit down on a crate, and wait', on: ['concern:screw'], then: 'It walks past you twice. Then it puts the screw down next to your shoe, very carefully, and takes a pebble for it' },
    { say: 'There is one part left over. There always is. See what it is', on: ['concern:chair'], then: 'It unfolds. It is a chair. Everybody is sitting, and there is one more. You look at the last picture of the instructions again: it is not a mistake. That is how it is drawn. “Is there a lamp in the window?” says Tilda in your ear. There is. She doesn’t say why she wants to know' },
    { say: 'Uruk wants to write down what you have just done, on the back of the instructions. There are three gaps in the sentence. Fill them in so that all nine can say yes', on: ['concern:motion'], then: '“We lend what we have, all at the same moment, until lunch.” Nobody had to say that theirs is a copy. Nine hands go up' },
    { say: 'Lay all nine on top of each other, over the lamp in the middle of the table, torn edge on torn edge', on: ['concern:light'], then: 'No two of them have the same mistake, so one after the other all of them go away. There is a small gray moon, with a cross on it, and a line of signs. The interpreter reads it out, a little too quickly for somebody who has never seen it before: PLEASE CALL FOR IT HERE' },
    { say: 'You have a headset for the interpreter. Go through its channels. The card explains eleven, and there are twelve', on: ['concern:twelve'], then: 'Somebody says all of it again, in a language that nobody in here speaks. Behind you somebody stamps the snow off their boots. “Oh shit,” says Gus. “You can hear that one?”' },
    { say: SPOT.bench, on: ['concern:bench'], then: 'He gives you half of his sandwich. “Somebody has been listening to every large meeting there is, for a long time,” he says. “They mean no harm. I bring them their mail.” Where to? He points up, with the sandwich. Behind you the lamps go on in the only room for hundreds of miles. You carried that' },
    { say: 'Somebody has asked when the next meeting is. So this was the first one. Before they go home, Giza would like to have one sentence in writing. Go back in, and sign it', on: ['concern:sign'], then: 'Nine names, and yours: ON BEHALF OF ALL CONCERNED. At the top somebody has written THE ASSEMBLY OF WHOM IT MAY CONCERN, and below the sentence its one rule: there is always one more chair than people. Behind the glass the interpreter writes it down as well. Twice. Now that everybody else has, everybody lets you make a tracing: nine sheets, and one clip. You are the only one without an original, so they send you to the moon. Nobody asks for the headset back. When you turn around to say thank you, there is a card in the glass box: BACK IN 5 MINUTES' },
  ], pays: { cash: 200 } })

/** made: whether the first meeting is there, where one gets the headset. Otherwise it comes with the mail. */
export const tune = (after: string[], made: boolean): Quest => ({ id: 'tune', chapter: 'The Layover', name: 'Channel twelve', after, from: GUS,
  say: 'There is a rest stop up there, with its lights on: the Layover. You have a headset with twelve channels, and a card that explains eleven of them. The card is no use up there.',
  hello: made
    ? ['Going all the way up? Then keep that headset on. It will be no use at first. Give it a minute.', 'And say hello to whoever is at the counter. From me. I have never seen them with their hat off.']
    : ['This came in the bag, for you. It’s warm. Somebody has put a headset into an envelope. No letter, only a peppermint.', '“For the way up”, it says. Twelve channels, and a card that explains eleven of them. I would keep it on, if I were you. Somebody has gone to some trouble.'],
  steps: [
    { say: 'Keep the headset on when you dock at the Layover', on: ['land:layover'], then: 'Everybody is talking. It sounds like a train station in the rain, and you don’t understand a word of it' },
    { say: 'You can’t read the signs, either. But there is a counter under the large board, and a bell. Ring it', on: ['tune:bell'], then: made ? `A hand comes up from below. It isn’t a hand. It is the end of an ear, and it has a glove on that you know from ${SPOT.glove}` : 'A hand comes up from below. It isn’t a hand. It is the end of an ear, with a glove on, and it is listening to you' },
    { say: 'Hold out the headset', on: ['tune:dial'], then: '“Next!” says the one with three eyes. “Next!” says the cook. They have been saying it to you since you came in. It means hello' },
  ], pays: { cash: 40 } })
/** What Hark says while they turn the dial, from the word on at which one understands it. */
export const TUNING = { odd: 'One moment, please. You have it on', clear: 'four. Nobody up here has ever been on four.', then: ['There. That is Counter. Nearly everybody speaks it to somebody else’s people. If somebody doesn’t, it will be a bit rough. Then you ask them nicely.', '“Say hello from me,” he said? He did. I heard him.'] }

export const chair = (after: string[]): Quest => ({ id: 'chair', chapter: 'Next, please', name: 'Any other business', after, from: HARK,
  say: 'Hark is the interpreter from the glass box in the snow, and has never said anything of their own. Everybody out there had a table once, for all of them. It broke in the war, and nobody has sat down together since.',
  hello: ['“It is with great pleasure.” “Further to your letter.” Sorry. It takes me a moment to get to the end of other people.', 'There is a meeting, on a world called Fallow. That is where the war stopped. The machines that were to finish it sat down in a field, all at once, and never got up. Everybody goes there once a year, sits on a machine’s knee, and shouts across to the others about who began it.', 'I have told them about your table in the snow. They have gone very quiet. They would like to see one of you.', 'Bring the paper that the nine have signed. And I have written to your mailman. I have had something of his for quite some time.'],
  steps: [
    { say: 'Fly to Fallow, and go to the row of machines', on: ['visit:fallow'], then: 'Four hundred machines of war sit in flowers up to the knee, and on every knee somebody has a picnic. In the middle of the row there is a gap, and in the gap stands an empty chair' },
    { say: 'Somebody wants to know who sent you. Show them the paper', on: ['chair:behalf'], then: '“All concerned,” they read. “Concerned about what?” Nobody at home could have told them, either' },
    { say: 'Ask three of them who began the war', on: ['chair:hear'], many: 3, then: 'Three stories, and all of them are true. Each time it was somebody else. And each of them had their lunch on the same odd tray, with a crooked edge' },
    { say: 'You have seen edges like that. Get them to lend you the trays: there is a sentence with three gaps again', on: ['chair:motion'], then: '“We say what we owe, all at the same moment, until lunch.” It is very loud for a minute. Then it is very quiet, and somebody passes somebody the salt' },
    { say: 'Carry the six trays to the gap in the row, and lay them down where their edges fit', on: ['chair:tray'], many: TRAYS.length, then: 'It is a table. It was always a table. And there is a large piece missing' },
    { say: 'A mail cart is coming down the row. Sign for what is on it', on: ['chair:letter'], then: '“Next door,” says Gus. “One letter. For all of them.” It is 300,000 years late, and a bit. He ticks the line in the book, and then he has to sit down for a bit. The rest of the cart is your table: the nine have sent it, with the kettle' },
    { say: 'Your nine pieces fit into the gap. Everybody has a leg to hold. Count to three', on: ['chair:push'], then: 'It stands. It is not round, it is too long, and it has two kinds of wood. Everybody fits' },
    { say: 'Now the empty chair. There is a card on it, face down, and nobody has touched it since the war. Turn it over', on: ['chair:card'], then: 'NEXT, says the card. Below that are two names in ink. One of them is spelled wrong, in the other one’s hand. They all thought that it was kept for somebody who is gone. It was for whoever comes next. They had the same rule: always one more chair than people' },
    { say: 'It is your chair. Sit down, and listen to Hark', on: ['chair:sit'], then: 'Nobody claps. Somebody writes it on the board, under NEXT: EARTH, IN THEIR OWN HALL. Then somebody unfolds another chair, and puts it next to yours. “For your neighbor,” says Hark. “She is past the fence, and the government put her there, without asking anybody at this table. Nobody here has a color that goes that far. You have some. Keep mixing”' },
  ], pays: { cash: 500 } })
