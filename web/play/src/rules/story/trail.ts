/**
 * The rest of the trail of the nine copies: the holders who have a quest of their own here, the one under water and the one in the cave first.
 * Everybody who was ever the center of the world was sure to have the original, and all eight were copied from number one. What it says, and
 * what every one of them took it for, is in docs/progression.md, under "Nine copies". Only the quests: a stop for each comes with the place, and
 * then its switch in BUILT is turned on (journey.ts). Until then its holder has only written (mail.ts).
 */
import type { Quest, Story } from './story'

export type Place = 'salisbury' | 'eighty' | 'bridge' | 'alexandria' | 'uruk' | 'cave'
/** Which quest goes with which place. */
export const PLACE_OF: Record<string, Place> = { charter: 'salisbury', opening: 'eighty', knots: 'bridge', borrowed: 'alexandria', receipt: 'uruk', hands: 'cave' }
const LONDON = 'The clerk in London'

export const holders = (from: string): Record<'charter' | 'opening' | 'knots' | 'borrowed' | 'receipt' | 'hands', Quest> => ({
  charter: { id: 'charter', chapter: 'Two stolen seconds', name: 'A quiet word', from: LONDON,
    say: 'The best of the four letters of 1215 that are left lies in Salisbury, in a room with eight sides. It is evening, there is a choir, and one does not walk through a choir.',
    steps: [
      { say: 'Take the tour to Salisbury', on: ['visit:salisbury'], then: 'It has the tallest spire in the country, 404 feet of it. Nobody mentions that. They wait until you do' },
      { say: 'Cross the nave to the cloister. Walk while they sing, and stand still when they breathe', on: ['charter:cross'], then: 'The last note goes up into the roof, and takes its time coming down' },
      { say: 'Find the letter, in the room with eight sides', on: ['charter:read'], then: 'It is one sheet, written very small. A king had to promise that the law is for him as well. It did not last ten weeks, and it has lasted 800 years' },
      { say: 'Next to it lies copy eight. Hold the photograph from London against it', on: ['charter:trace'], then: 'It really is a very poor photograph. It wants more light than there is in here' },
    ], pays: { cash: 140 } },
  opening: { id: 'opening', chapter: 'Gate fifty-two', name: 'The opening', spare: true,
    say: 'In your lab there is a door that wasn’t there yesterday. It is black, with LII over it, and behind it somebody is cheering. Everybody says no, and there is a ticket.',
    hello: ['No. Not that one. Black is for closets: the lab needs a room, so it grows one, and nobody has to go anywhere. We don’t do black with SEATS in it. You will break something in there, and nothing in there can be broken, so what is the point. Both of those. I’m not discussing it.',
      'I went once, for a sandwich. I have had that sandwich four times now. It was not a good sandwich.',
      'What do you mean, the ticket can’t be returned? THAT is the reason? You needed the seat, and it isn’t there any more, so the lab has gone and made room for – no. No! It is a very good seat, though, isn’t it. Lowest row. I hate this.',
      'Fine. One hour. Don’t touch anything. Don’t not touch anything, either, that is how I lost a cousin. And don’t ask me how it works. I have heard me explain it. I was wrong, and it took all afternoon.'],
    steps: [
      { say: 'Go through the black door in your lab, the one with LII over it. Nobody is in favor of it', on: ['eighty:in'], then: 'It is the Colosseum, and it is new. White, and red, and gold, and it still smells of wet plaster' },
      { say: 'Everybody has a ticket. Follow yours: gate LII, up the stairs, block VII', on: ['eighty:seat'], then: 'Fifty thousand people, and none of them has ever seen anything this large. Neither have you' },
      { say: 'High up, sailors are pulling a roof over all of it, by hand. Lend them one', on: ['eighty:sail'], then: 'A shadow as large as a city block goes over the seats, and fifty thousand people say “ah”. Somebody next to you looks at your hat for quite a while, and at your face, and makes a note' },
      { say: 'Somebody down in the passages has put a suitcase next to a lift, and walks off, a little lost. Follow them', on: ['eighty:follow'], then: 'They get into a line. You know that back of a head' },
      { say: 'Go back before the hour is over. Do not run', on: ['eighty:out'], then: 'It is quiet in the lab, and it has been about a minute. In your pocket there is some sand. It is still warm' },
    ], pays: { cash: 200 } },
  knots: { id: 'knots', chapter: 'The souvenir', name: 'Every June', from,
    say: 'In the Andes hangs a bridge made of grass. It is about five hundred years old, and it was made last June. It is both.',
    steps: [
      { say: 'Take the tour to Q’eswachaka, in Peru', on: ['visit:bridge'], then: 'Four villages twist it out of grass, every June, in three days. Then they cut the old one off and let the river have it' },
      { say: 'Help with one of the big ropes: pull when they pull', on: ['knots:pull'], many: 3, then: 'It is as thick as your leg, and it was a hillside last week' },
      { say: 'Take the cord from the runner, and bring it to the next one. Over the bridge, up the steps, before the horn sounds twice', on: ['knots:run'], then: 'You hand it on without stopping. That is the whole art of it. That way a message could go 150 miles in a day' },
      { say: 'Feel along the cord with the reader', on: ['knots:read'], then: 'A knot for ONE, a knot for THREE, and a long loose piece. “Something is held,” they say, “and nobody has come to hold the other end”' },
    ], pays: { cash: 160 } },
  borrowed: { id: 'borrowed', chapter: 'The bottom of the harbor', name: 'Fifteen talents', after: ['tower'], from,
    say: 'Number four is in Alexandria, under water. The city once borrowed three great originals from Athens, for a fortune as a deposit. It sent back three lovely copies, and said that Athens could keep the money.',
    hello: ['Eight! I have put eight pins into the map. I have never been so happy with a map.', 'Seven of them have somebody who sits in front of it, and one would have to ask. In writing. That takes until spring. But one hum comes from the bottom of the harbor in Alexandria. I have looked it up, and there is no form for the bottom of a harbor. So one may simply go.', 'Every ship that came in there had to hand over its books. They were copied, and the ship got the copy. So they had the original of everything, and it lies in the water now, with most of the lighthouse. Can you hold your breath? It makes a difference this time.'],
    steps: [
      { say: 'Take the tour to Alexandria, to the fort at the end of the harbor', on: ['visit:pharos'], then: 'Here stood a lighthouse, over three hundred feet high, for one and a half thousand years. The fort is made of what was left of it' },
      { say: 'Dive down to the stones. Follow the ones that were cut by hand', on: ['pharos:dive'], then: 'Blocks as large as buses, and a sphinx, with fish going in and out between its paws' },
      { say: 'Turn the old mirror until the sun falls through the door in the rock', on: ['pharos:light'], many: 3, then: 'It goes from one to the next to the next, like it did for the ships. The last of it lands on a shelf' },
      { say: 'Read the label on the jar, and bring up only what is written on it', on: ['pharos:read'], then: 'A sheet of lead, rolled up. COPY FOUR. The librarians had filed it under tragedies: “The one that was left behind”' },
      { say: 'Somebody from the library is waiting up on the quay, with a towel. Show them what you have', on: ['pharos:tell'], then: 'You lay your new tracing on the one from Washington, and hold both against the sky. The same four lines, and the same torn edge. Only the gray smudge in the middle isn’t the same one, and in the third line there is a stroke too many. So somebody has copied it wrong. Or both of them have' },
    ], pays: { cash: 180 } },
  receipt: { id: 'receipt', chapter: 'The souvenir', name: 'Barley, 37 months', from,
    say: 'The oldest name that anybody has found in writing is perhaps not that of a king, or a hero, or a god. It is on a bill for barley.',
    steps: [
      { say: 'Take the tour to Uruk, in the south of Iraq', on: ['visit:uruk'], then: 'It was the largest city in the world, five thousand years ago. The river has moved away since, and nobody told the city' },
      { say: 'The excavators have a guard dog, a teapot and a spare trowel. Trade your way from the one to the other until somebody shows you the clay', on: ['uruk:trade'], many: 3, then: 'Everybody thinks they have made the better deal. That is how one knows that it was a good one' },
      { say: 'Roll the seal over wet clay, and look at the picture that comes out', on: ['uruk:seal'], then: 'The same signs, and for the first time there is a line under them, where one signs' },
      { say: 'Find the shelf that it belongs on: sort it by what it is, not by what everybody has said it is', on: ['uruk:sort'], then: 'Not with the treasure, not with the laws, not with the prayers. It goes on the shelf with the receipts. It was a receipt all along, and only an accountant could tell' },
    ], pays: { cash: 180 } },
  hands: { id: 'hands', chapter: 'Hands', name: 'Number one', after: ['borrowed'], from,
    say: 'On Sulawesi people held their hands against the rock and blew paint around them, more than 50,000 years ago. For a long time Europe was sure that it had invented painting.',
    hello: ['Copied WRONG? I have asked around at the counter. Nobody has ever copied anything wrong. I have it in writing, twice, and it isn’t the same both times.', 'And now they write to us! Six letters, and each of them has the only original. They are in your mailbox. None of them lets go of it, and each of them would like to know what the others have got. You are welcome to go and look, all of them say so. It isn’t necessary. It would be polite.', 'But you have heard eight hums. One was in the harbor, and six have written. One has not. Number ONE has not. I have written to it, and the letter came back: NO DOOR.', 'It is a cave, on an island in Indonesia. If anybody has got it right, then that wall has. The famous ones there have people who look after them, as they should. This one is small, and on nobody’s list. Take a small light. Touch nothing.'],
    steps: [
      { say: 'Take the tour to Maros, on Sulawesi', on: ['visit:maros'], then: 'Towers of rock stand in the rice fields, with a forest on every one of them. It looks like a place that somebody would remember' },
      { say: 'Climb up to the cave', on: ['cave:climb'], then: 'It is cool in here, and very still. Somebody else’s fire has made the roof black' },
      { say: 'Put out all of your lights but the smallest', on: ['cave:dark'], then: 'It takes a moment. Then there are hands. All over the wall, up to where somebody had to be lifted' },
      { say: 'Look at them, one after the other', on: ['cave:hands'], many: 5, then: 'Large ones, small ones. A child’s. And one with a finger too many. There are people who have that. You count again' },
      { say: 'Look at what is painted next to it', on: ['cave:picture'], then: 'COPY ONE. Somebody has painted a visitor, very exactly, the way one paints what nobody is going to believe. A small one, with one bare foot, and the foot has three heels. Next to them are the signs, and a crooked line goes around all of it. But water has been at the wall, and half of it has run. Nobody could copy it today' },
      { say: 'There is something under the picture, and it is very small. Look closer', on: ['cave:marks'], then: 'Eight times somebody has stood here with a little light, and has copied what is on this wall. Not from each other: all of them from here. None of them could read it, and all of them could tell that it was important. And each of them was in a hurry, and got something else wrong. You leave no mark. You only count them once more' },
    ], pays: { cash: 250 } },
})

/**
 * What comes of it. Everybody hates going back, everybody goes, and each time it is for a worse reason. One small stupid thing is wrong
 * afterwards, putting it right makes it larger, and then nobody speaks of it again. It takes nothing away, nothing waits for it, and it
 * never is about Rome: the one with the chisel is the only sensible person in it. The rule for all of it is in docs/progression.md, under "Black".
 */
export const MESS: Quest = { id: 'mess', chapter: 'Gate fifty-two', name: 'We don’t do black', spare: true, after: ['opening'], until: ['weekend'],
  say: 'There is an old statue in the Forum. It is in every guidebook. It has your hat on.',
  hello: ['Did you touch anything? A ROPE? I said don’t – no. I said both. That one is on me.',
    'There is a statue of you in the Forum. It has always been there. I walked past there an hour ago and it had NOT always been there. This is what I mean. This is why we don’t.',
    'So we go back in, and tell them not to. That door is still in your lab, I have looked. Five minutes. Yes, I know what I said. I said it before there was a statue.'],
  steps: [
    { say: 'Look for yourself in the Forum. You are made of marble', on: ['mess:find'], then: 'TO WHOEVER HELD THE ROPE. It is a very good likeness. They have even got the thing you do with your mouth' },
    { say: 'Back through the door in your lab, the one with LII over it, for five minutes. Find whoever made it, and tell them no', on: ['mess:no'], then: 'You said no, very clearly, with one hand up. They liked the hand. It is twice as tall now, and it has the hand up' },
    { say: 'Once more through LII. Tilda is coming along, so that somebody does it properly', on: ['mess:both'], then: 'It is called The Quarrel, and there are two of you on it. She has her finger in your face. People write books about the finger' },
    { say: 'Shake hands on it, in the Forum: nobody goes back in, and nobody ever speaks of this', on: ['mess:hush'], then: 'Nobody does. It is eighteen feet tall. And where the door was in your lab, there is a wall' },
  ], pays: { cash: 60 } }
/** What stands in the Forum today, for whoever looks: nothing, somebody with a hat, the same with a hand up, or the two of them. It stays. */
export const statue = (s: Pick<Story, 'done' | 'at'>): 0 | 1 | 2 | 3 => {
  if (s.done.includes('mess')) return 3
  if (!s.done.includes('opening')) return 0
  const at = s.at.mess ?? []
  return at[2] ? 3 : at[1] ? 2 : 1
}
/** The one with the chisel, who does just what one tells them. */
export const SCULPTOR = {
  first: { ask: ['No statue, please', 'It wasn’t me', 'I was never here'], say: ['No statue. With the hand like that? Hold it. Hold it there. That is much better.', 'Of course not. Modest, too. I will put that in the shoulders.', 'Never here. Then people will want to see what you looked like.'] },
  second: ['“They don’t LISTEN,” says Tilda. “You. Put that down. We are not here, we were never here, and that is not my nose.”', '“Whose is it?” says the one with the chisel, very politely, and has a look.', '“Don’t point,” you say. “I am not POINTING,” says Tilda, and points.'],
}
